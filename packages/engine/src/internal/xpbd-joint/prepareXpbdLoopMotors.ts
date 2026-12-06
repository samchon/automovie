import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { AutoMovieEngineXpbdMath } from "../../physics/AutoMovieEngineXpbdMath";
import type { IXpbdLoopMotorRow } from "./IXpbdLoopMotorRow";
import { prepareXpbdJointAnchorArm } from "./prepareXpbdJointAnchorArm";
import { prepareXpbdLoopMotorClamp } from "./prepareXpbdLoopMotorClamp";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/**
 * Prepare the motors of a joint outside the forest, solved with its own
 * attachment's velocity rows.
 */
export function prepareXpbdLoopMotors(
  joint: AutoMovieEngineXpbdJoint,
): (h: number, clamp: ReturnType<typeof prepareXpbdLoopMotorClamp>) => void {
  const { parent, child, motors } = joint;
  const parentRotation: IAutoMovieQuaternion = joint.parentFrame().rotation;
  const armOfParent: () => IAutoMovieVector3 = prepareXpbdJointAnchorArm(
    parent,
    joint.parentFrame().position,
  );
  const armOfChild: () => IAutoMovieVector3 = prepareXpbdJointAnchorArm(
    child,
    joint.childFrame().position,
  );
  return (h, clamp): void => {
    if (!parent.dynamic && !child.dynamic) return;
    const base: IAutoMovieQuaternion = multiplyQuaternion(
      parent.orientation,
      parentRotation,
    );
    const rows: IXpbdLoopMotorRow[] = [];
    for (const [index, motor] of motors.entries())
      if (
        motor !== undefined &&
        motor.damping > 0 &&
        motor.maximumTorque > 0
      )
        rows.push({
          axis: rotateVectorQuaternion(
            base,
            joint.axes[index]!.unit,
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
}

/**
 * The two bodies of a joint with their anchors' world arms.
 */
interface IPair {
  parent: AutoMovieEngineXpbdBody;
  child: AutoMovieEngineXpbdBody;
  armP: IAutoMovieVector3;
  armC: IAutoMovieVector3;
}

/**
 * The anchors' relative velocity (child minus parent) and each axis's
 * relative angular velocity.
 */
function measure(pair: IPair, rows: readonly IXpbdLoopMotorRow[]): number[] {
  const u: IAutoMovieVector3 = subtractVector3(
    pair.child.velocityAtPoint(
      addVector3(pair.child.center, pair.armC),
    ),
    pair.parent.velocityAtPoint(
      addVector3(pair.parent.center, pair.armP),
    ),
  );
  const omega: IAutoMovieVector3 = subtractVector3(
    pair.child.angularVelocity,
    pair.parent.angularVelocity,
  );
  return [
    u.x,
    u.y,
    u.z,
    ...rows.map((row: IXpbdLoopMotorRow): number =>
      dotVector3(omega, row.axis),
    ),
  ];
}

/**
 * A block solution's impulses on the child: the attachment's at its anchor
 * and the motors' summed angular one.
 */
interface IImpulse {
  point: IAutoMovieVector3;
  angular: IAutoMovieVector3;
}

/**
 * Read the attachment impulse and the summed motor angular impulse from
 * unknowns `x`.
 */
function impulses(
  rows: readonly IXpbdLoopMotorRow[],
  x: readonly number[],
): IImpulse {
  let angular: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  rows.forEach((row: IXpbdLoopMotorRow, index: number): void => {
    angular = addVector3(
      angular,
      scaleVector3(row.axis, x[3 + index]!),
    );
  });
  return { point: { x: x[0]!, y: x[1]!, z: x[2]! }, angular };
}

/**
 * The change of the measured velocities under unknowns `x`: the attachment
 * impulse on the child at its anchor, opposite on the parent, then one
 * angular impulse per axis.
 */
function respond(
  pair: IPair,
  rows: readonly IXpbdLoopMotorRow[],
  x: readonly number[],
): number[] {
  const impulse: IImpulse = impulses(rows, x);
  const c: IChange = change(pair.child, pair.armC, impulse, 1);
  const q: IChange = change(pair.parent, pair.armP, impulse, -1);
  const du: IAutoMovieVector3 = subtractVector3(
    c.linear,
    q.linear,
  );
  const dw: IAutoMovieVector3 = subtractVector3(
    c.angular,
    q.angular,
  );
  return [
    du.x,
    du.y,
    du.z,
    ...rows.map((row: IXpbdLoopMotorRow): number =>
      dotVector3(dw, row.axis),
    ),
  ];
}

/**
 * The velocity change of one body's anchor point and its rotation.
 */
interface IChange {
  linear: IAutoMovieVector3;
  angular: IAutoMovieVector3;
}

/**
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
  const spin: IAutoMovieVector3 = scaleVector3(
    body.frozenInverseInertia(
      addVector3(
        crossVector3(arm, impulse.point),
        impulse.angular,
      ),
    ),
    sign,
  );
  return {
    linear: addVector3(
      scaleVector3(impulse.point, sign * body.inverseMass()),
      crossVector3(spin, arm),
    ),
    angular: spin,
  };
}

/**
 * Prepare the joint's block: attachment rows `du = -u`, free motor rows `dv_i +
 * mu_i / (h c_i) = s_i - v_i`, held motor rows `mu_i = fixed`.
 */
function prepareSolveBlock(
  pair: IPair,
  rows: readonly IXpbdLoopMotorRow[],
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
    const row: IXpbdLoopMotorRow | undefined = i < 3 ? undefined : rows[i - 3];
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
