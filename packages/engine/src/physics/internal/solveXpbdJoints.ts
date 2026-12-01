import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalRotationVector } from "../AutoMovieEnginePhysicalRotationVector";
import type { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdJoint } from "../AutoMovieEngineXpbdJoint";
import { AutoMovieEngineXpbdMath } from "../AutoMovieEngineXpbdMath";
import type { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";
import { solveXpbdArticulation } from "./solveXpbdArticulation";
import { solveXpbdJointTree } from "./solveXpbdJointTree";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * The joint phase of one extended position-based dynamics step (Mueller,
 * Macklin, Chentanez, Jeschke and Kim 2020, section 3.3 and 3.4).
 *
 * `preparePositions` closes each joint's anchor gap with a hard point constraint
 * solved as one 3x3 block, then turns the child toward the nearest admitted
 * rotation of its anchor frame relative to the parent's, again as one block:
 * the box of the profile's free axes, locked axes held at zero
 * (`projectPhysicalJointRotation`), and the clinical swing-twist limit where
 * the joint declares one (`limitPhysicalSwingTwist`). Solving each attachment's
 * rows together removes the whole linearized error in one correction, whatever
 * the inertia's anisotropy, where a scalar constraint along the error direction
 * converges only over passes. `prepareMotors` drives each free axis's relative angular
 * velocity toward its motor's speed by the backward-Euler damper `mu = h c (s -
 * v')`, capped at the motor's torque times the substep, over each whole
 * articulation (`solveXpbdArticulation`) so a motor meets the inertia of
 * everything it moves; a joint outside the forest solves its motors with its
 * own attachment's velocity rows.
 */
export namespace solveXpbdJoints {
  /*
   * Prepare the position pass over the joints: each articulation's joints
   * projected together by the tree's direct Newton solve
   * (`solveXpbdJointTree`), then each joint outside the forest (closing a loop,
   * or with a kinematic child) by its own block correction.
   * Parameter h: The substep, seconds.
   * Returns: The stage of the world's forest, which holds while no jointed body
   * turns dynamic or kinematic and no joint is made; its reader is one pass over
   * the joints, in creation order, at their present poses.
   */
  export function preparePositions(
    h: number,
  ): (kept: AutoMovieEngineXpbdArticulation.IForest) => () => void {
    const prepareProject: (
      top: AutoMovieEngineXpbdArticulation.INode,
    ) => () => void = solveXpbdJointTree.prepareProject(h);
    return (kept: AutoMovieEngineXpbdArticulation.IForest): (() => void) => {
      const trees: (() => void)[] = kept.nodes
        .filter(
          (node: AutoMovieEngineXpbdArticulation.INode): boolean =>
            node.parent === undefined && node.children.length !== 0,
        )
        .map(prepareProject);
      const loops: (() => void)[] = kept.loops.map(preparePosition);
      return (): void => {
        for (const project of trees) project();
        for (const position of loops) position();
      };
    };
  }

  /*
   * Prepare the block correction of a joint outside the forest.
   */
  function preparePosition(joint: AutoMovieEngineXpbdJoint): () => void {
    const { parent, child } = joint;
    const { swingTwist } = joint.joint;
    const armOfParent: () => IAutoMovieVector3 = prepareAnchorArm(
      parent,
      joint.parentFrame().position,
    );
    const armOfChild: () => IAutoMovieVector3 = prepareAnchorArm(
      child,
      joint.childFrame().position,
    );
    const parentRotation: IAutoMovieQuaternion = joint.parentFrame().rotation;
    const childRotation: IAutoMovieQuaternion = joint.childFrame().rotation;
    return (): void => {
      if (!parent.dynamic && !child.dynamic) return;

      // The anchors coincide.
      const armP: IAutoMovieVector3 = armOfParent();
      const armC: IAutoMovieVector3 = armOfChild();
      const gap: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(parent.center, armP),
        AutoMovieEngineVector3.add(child.center, armC),
      );
      if (AutoMovieEngineVector3.length(gap) > 0)
        AutoMovieEngineXpbdMath.point(child, parent, gap, armC, armP);

      // The child's anchor frame turns into the admitted rotation.
      const base: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        parent.orientation,
        parentRotation,
      );
      const relative: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(base),
        AutoMovieEngineQuaternion.multiply(child.orientation, childRotation),
      );
      const boxed: IAutoMovieQuaternion =
        AutoMovieEnginePhysics.projectPhysicalJointRotation(
          joint.joint,
          relative,
        );
      const admitted: IAutoMovieQuaternion =
        swingTwist === undefined
          ? boxed
          : AutoMovieEnginePhysics.limitPhysicalSwingTwist(swingTwist, boxed);
      const correction: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVector(
          base,
          AutoMovieEnginePhysicalRotationVector.log(
            AutoMovieEngineQuaternion.multiply(
              admitted,
              AutoMovieEngineQuaternion.inverse(relative),
            ),
          ),
        );
      if (AutoMovieEngineVector3.length(correction) > 0)
        AutoMovieEngineXpbdMath.rotation(child, parent, correction);
    };
  }

  /*
   * Prepare the velocity pass of the joints' motors. Every articulation's motors are
   * solved at once over its tree (`solveXpbdArticulation`). A joint outside the
   * forest (closing a loop, or with a kinematic child) has its motor rows
   * solved together with its own attachment's three velocity rows: unknowns are
   * the attachment impulse `p` and one angular impulse `mu_i` per motor axis
   * `a_i`, the attachment rows ask the anchors' relative velocity to vanish,
   * and each motor row is the backward-Euler damper `mu_i = h c_i (s_i - v_i')`
   * on the axis's relative angular velocity after the impulse, `v_i' + mu_i /
   * (h c_i) = s_i`. A motor whose impulse exceeds its cap `tau_i h` is held at
   * the cap and the rest re-solved.
   * Parameter h: The substep, seconds.
   * Returns: The stage of the world's joints, in creation order, and their
   * forest, which holds as `preparePositions` says; its reader is one pass with
   * the step's contacts, which hold each tree at its supports. A root body
   * carries the task its tree's supports should meet
   * (`AutoMovieEngineXpbdBody.rootTask`) and their cascade's warm start, kept
   * across steps (`AutoMovieEngineXpbdBody.activeSet`).
   */
  export function prepareMotors(
    h: number,
  ): (
    joints: readonly AutoMovieEngineXpbdJoint[],
    kept: AutoMovieEngineXpbdArticulation.IForest,
  ) => (contacts: readonly AutoMovieEngineXpbdWorld.IContact[]) => void {
    const prepareLoop: (joint: AutoMovieEngineXpbdJoint) => () => void =
      prepareLoopMotors(h);
    return (
      joints: readonly AutoMovieEngineXpbdJoint[],
      kept: AutoMovieEngineXpbdArticulation.IForest,
    ): ((contacts: readonly AutoMovieEngineXpbdWorld.IContact[]) => void) => {
      const loops: (() => void)[] = kept.loops.map(prepareLoop);
      return (contacts: readonly AutoMovieEngineXpbdWorld.IContact[]): void => {
        solveXpbdArticulation.motors(joints, h, contacts);
        for (const loop of loops) loop();
      };
    };
  }

  /*
   * Prepare the motors of a joint outside the forest, solved with its own
   * attachment's velocity rows.
   */
  function prepareLoopMotors(
    h: number,
  ): (joint: AutoMovieEngineXpbdJoint) => () => void {
    const clamp: (
      rows: readonly IMotorRow[],
      held: readonly (number | null)[],
      solution: readonly number[],
    ) => (number | null)[] = prepareClamp(h);
    return (joint: AutoMovieEngineXpbdJoint): (() => void) => {
      const { parent, child, motors } = joint;
      const parentRotation: IAutoMovieQuaternion = joint.parentFrame().rotation;
      const armOfParent: () => IAutoMovieVector3 = prepareAnchorArm(
        parent,
        joint.parentFrame().position,
      );
      const armOfChild: () => IAutoMovieVector3 = prepareAnchorArm(
        child,
        joint.childFrame().position,
      );
      const units: IAutoMovieVector3[] = joint.joint.axes.map(
        (declared: IAutoMoviePhysicalJointAxis): IAutoMovieVector3 =>
          axisUnit(declared.axis),
      );
      return (): void => {
        if (!parent.dynamic && !child.dynamic) return;
        const base: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          parent.orientation,
          parentRotation,
        );
        const rows: IMotorRow[] = [];
        for (const [index, motor] of motors.entries())
          if (
            motor !== undefined &&
            motor.damping > 0 &&
            motor.maximumTorque > 0
          )
            rows.push({
              axis: AutoMovieEngineQuaternion.rotateVector(
                base,
                units[index]!,
              ),
              motor,
            });
        if (rows.length === 0) return;
        const pair: IPair = {
          parent,
          child,
          armP: armOfParent(),
          armC: armOfChild(),
        };

        // Present relative velocities: the anchors', then each motor axis's.
        const present: number[] = measure(pair, rows);
        const solve: (held: readonly (number | null)[]) => number[] | null =
          prepareSolveBlock(pair, rows, present, h);
        // Each round holds at least one more motor at its cap, so at most
        // one round per motor follows the first.
        let held: (number | null)[] = rows.map((): null => null);
        let solution: number[] | null = solve(held);
        while (solution !== null) {
          const next: (number | null)[] = clamp(rows, held, solution);
          if (
            next.every(
              (impulse: number | null, index: number): boolean =>
                (impulse === null) === (held[index] === null),
            )
          )
            break;
          held = next;
          solution = solve(held);
        }
        if (solution === null) return;
        const impulse: IImpulse = impulses(rows, solution);
        AutoMovieEngineXpbdMath.impulse(
          child,
          parent,
          impulse.point,
          pair.armC,
          pair.armP,
        );
        AutoMovieEngineXpbdMath.spin(child, parent, impulse.angular);
      };
    };
  }

  /*
   * Prepare the holds of a solution: each free motor whose impulse exceeds its
   * cap on that impulse's direction is held at the cap, the held ones stay.
   */
  function prepareClamp(
    h: number,
  ): (
    rows: readonly IMotorRow[],
    held: readonly (number | null)[],
    solution: readonly number[],
  ) => (number | null)[] {
    return (
      rows: readonly IMotorRow[],
      held: readonly (number | null)[],
      solution: readonly number[],
    ): (number | null)[] =>
      rows.map((row: IMotorRow, index: number): number | null => {
        const mu: number = solution[3 + index]!;
        const cap: number = AutoMovieEngineXpbdJoint.cap(row.motor, mu, h);
        const fixed: number | null = held[index]!;
        return fixed === null && Math.abs(mu) > cap
          ? Math.sign(mu) * cap
          : fixed;
      });
  }

  /*
   * One motor row of a joint's velocity block.
   */
  interface IMotorRow {
    /*
     * The free axis in world space.
     */
    axis: IAutoMovieVector3;

    /*
     * The axis's motor.
     */
    motor: AutoMovieEngineXpbdJoint.IMotor;
  }

  /*
   * The two bodies of a joint with their anchors' world arms.
   */
  interface IPair {
    parent: AutoMovieEngineXpbdBody;
    child: AutoMovieEngineXpbdBody;
    armP: IAutoMovieVector3;
    armC: IAutoMovieVector3;
  }

  /*
   * The anchors' relative velocity (child minus parent) and each axis's
   * relative angular velocity.
   */
  function measure(pair: IPair, rows: readonly IMotorRow[]): number[] {
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      pair.child.velocityAtPoint(
        AutoMovieEngineVector3.add(pair.child.center, pair.armC),
      ),
      pair.parent.velocityAtPoint(
        AutoMovieEngineVector3.add(pair.parent.center, pair.armP),
      ),
    );
    const omega: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      pair.child.angularVelocity,
      pair.parent.angularVelocity,
    );
    return [
      u.x,
      u.y,
      u.z,
      ...rows.map((row: IMotorRow): number =>
        AutoMovieEngineVector3.dot(omega, row.axis),
      ),
    ];
  }

  /*
   * A block solution's impulses on the child: the attachment's at its anchor
   * and the motors' summed angular one.
   */
  interface IImpulse {
    point: IAutoMovieVector3;
    angular: IAutoMovieVector3;
  }

  /*
   * Read the attachment impulse and the summed motor angular impulse from
   * unknowns `x`.
   */
  function impulses(
    rows: readonly IMotorRow[],
    x: readonly number[],
  ): IImpulse {
    let angular: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    rows.forEach((row: IMotorRow, index: number): void => {
      angular = AutoMovieEngineVector3.add(
        angular,
        AutoMovieEngineVector3.scale(row.axis, x[3 + index]!),
      );
    });
    return { point: { x: x[0]!, y: x[1]!, z: x[2]! }, angular };
  }

  /*
   * The change of the measured velocities under unknowns `x`: the attachment
   * impulse on the child at its anchor, opposite on the parent, then one
   * angular impulse per axis.
   */
  function respond(
    pair: IPair,
    rows: readonly IMotorRow[],
    x: readonly number[],
  ): number[] {
    const impulse: IImpulse = impulses(rows, x);
    const c: IChange = change(pair.child, pair.armC, impulse, 1);
    const q: IChange = change(pair.parent, pair.armP, impulse, -1);
    const du: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      c.linear,
      q.linear,
    );
    const dw: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      c.angular,
      q.angular,
    );
    return [
      du.x,
      du.y,
      du.z,
      ...rows.map((row: IMotorRow): number =>
        AutoMovieEngineVector3.dot(dw, row.axis),
      ),
    ];
  }

  /*
   * The velocity change of one body's anchor point and its rotation.
   */
  interface IChange {
    linear: IAutoMovieVector3;
    angular: IAutoMovieVector3;
  }

  /*
   * One body's anchor velocity and angular velocity change under the impulses,
   * taken with `sign`.
   */
  function change(
    body: AutoMovieEngineXpbdBody,
    arm: IAutoMovieVector3,
    impulse: IImpulse,
    sign: number,
  ): IChange {
    if (!body.dynamic)
      return { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } };
    const spin: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      body.frozenInverseInertia(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.cross(arm, impulse.point),
          impulse.angular,
        ),
      ),
      sign,
    );
    return {
      linear: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(impulse.point, sign * body.inverseMass()),
        AutoMovieEngineVector3.cross(spin, arm),
      ),
      angular: spin,
    };
  }

  /*
   * Prepare the joint's block: attachment rows `du = -u`, free motor rows `dv_i +
   * mu_i / (h c_i) = s_i - v_i`, held motor rows `mu_i = fixed`.
   */
  function prepareSolveBlock(
    pair: IPair,
    rows: readonly IMotorRow[],
    present: readonly number[],
    h: number,
  ): (held: readonly (number | null)[]) => number[] | null {
    const size: number = 3 + rows.length;
    const units: number[][] = Array.from(
      { length: size },
      (_: unknown, i: number): number[] =>
        Array.from({ length: size }, (_: unknown, j: number): number =>
          j === i ? 1 : 0,
        ),
    );
    const columns: number[][] = units.map((unit: number[]): number[] =>
      respond(pair, rows, unit),
    );
    const free: number[][] = units.map((_: number[], i: number): number[] => {
      const row: IMotorRow | undefined = i < 3 ? undefined : rows[i - 3];
      return columns.map(
        (column: number[], j: number): number =>
          column[i]! +
          (row !== undefined && j === i ? 1 / (h * row.motor.damping) : 0),
      );
    });
    const asked: number[] = units.map((_: number[], i: number): number =>
      i < 3 ? -present[i]! : rows[i - 3]!.motor.speed - present[i]!,
    );
    return (held: readonly (number | null)[]): number[] | null =>
      AutoMovieEngineMath.solveLinearSystem(
        free.map((line: number[], i: number): number[] =>
          i < 3 || held[i - 3] === null ? line : units[i]!,
        ),
        asked.map((value: number, i: number): number =>
          i < 3 ? value : (held[i - 3] ?? value),
        ),
      );
  }

  /*
   * Prepare a body-frame anchor's world arm from the body's centre, at the
   * body's present orientation.
   */
  function prepareAnchorArm(
    body: AutoMovieEngineXpbdBody,
    anchor: IAutoMovieVector3,
  ): () => IAutoMovieVector3 {
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      anchor,
      body.centerOfMass,
    );
    return (): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(body.orientation, offset);
  }

  /*
   * A joint-frame axis's direction.
   */
  function axisUnit(
    axis: IAutoMoviePhysicalJointAxis["axis"],
  ): IAutoMovieVector3 {
    return {
      x: axis === "x" ? 1 : 0,
      y: axis === "y" ? 1 : 0,
      z: axis === "z" ? 1 : 0,
    };
  }
}
