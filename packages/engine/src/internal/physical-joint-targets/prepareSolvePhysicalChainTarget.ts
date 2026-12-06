import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSolvePhysicalChainTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  preparePhysicalSupportPoint,
} from "../physical-shape-reads/preparePhysicalSupportPoint";
import {
  prepareSeedPhysicalChainTarget,
} from "../physical-simulation/prepareSeedPhysicalChainTarget";
import { DAMPING_MAXIMUM } from "./DAMPING_MAXIMUM";
import { DAMPING_THRESHOLD } from "./DAMPING_THRESHOLD";
import type {
  ISolvePhysicalChainTargetAxis,
} from "./ISolvePhysicalChainTargetAxis";
import type {
  ISolvePhysicalChainTargetColumn,
} from "./ISolvePhysicalChainTargetColumn";
import type {
  ISolvePhysicalChainTargetJoint,
} from "./ISolvePhysicalChainTargetJoint";
import { MAXIMUM_STEP } from "./MAXIMUM_STEP";
import {
  prepareProjectPhysicalJointRotation,
} from "./prepareProjectPhysicalJointRotation";
import {
  prepareSetPhysicalTargetJointRotation,
} from "./prepareSetPhysicalTargetJointRotation";
import { smallestEigenvalue } from "./smallestEigenvalue";
import { solve3 } from "./solve3";
import { add } from "../vectors/vector3";
import { component } from "../vectors/vector3";
import { cross } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { inverse } from "../rotation/quaternion";
import { length } from "../vectors/vector3";
import { multiply } from "../rotation/quaternion";
import { prepareAxisAngle } from "../rotation/quaternion";
import { rotateVector } from "../rotation/quaternion";
import { subtract } from "../vectors/vector3";

export function prepareSolvePhysicalChainTarget(
  fixed: Omit<IAutoMovieSolvePhysicalChainTarget.IInput, "targets" | "goal">,
): (
  moment: Pick<
    IAutoMovieSolvePhysicalChainTarget.IInput,
    "targets" | "goal"
  >,
) => IAutoMovieSolvePhysicalChainTarget.IResult {
  /*
   * Bounded damped least squares on the admitted profile's actual joint frames,
   * its damping adapted to the chain's smallest singular value (Nakamura and
   * Hanafusa 1986; Buss 2004). This changes motor targets, never solved bodies.
   * Each angular update stays inside its source-derived box limit and rotates the
   * complete child subtree. The returned residual explicitly retains an
   * unreachable endpoint goal. Unchanged branches are borrowed; every written
   * pose shell is detached first.
   */
  if (
    fixed.iterations < 1 ||
    fixed.iterations > 64 ||
    fixed.tolerance <= 0 ||
    fixed.chain.length < 2
  )
    return (): IAutoMovieSolvePhysicalChainTarget.IResult => {
    throw new Error("Invalid physical chain target or work budget");
  };
  const endpoint: string = fixed.chain.at(-1)!;
  const seedTurn = {
    x: prepareAxisAngle({ x: 1, y: 0, z: 0 }),
    y: prepareAxisAngle({ x: 0, y: 1, z: 0 }),
    z: prepareAxisAngle({ x: 0, y: 0, z: 1 }),
  };
  const seed: ReturnType<typeof prepareSeedPhysicalChainTarget> =
    prepareSeedPhysicalChainTarget({
      profile: fixed.profile,
      chain: fixed.chain,
      localPoint: fixed.localPoint,
      tolerance: fixed.tolerance,
    });
  const tipOf: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3 =
    preparePhysicalSupportPoint(fixed.localPoint);
  const joints: IAutoMoviePhysicalJoint[] = fixed.chain
    .map((bone: string): IAutoMoviePhysicalJoint | undefined =>
      fixed.profile.joints
        .filter(
          (joint: IAutoMoviePhysicalJoint): boolean => joint.child === bone,
        )
        .at(-1),
    )
    .flatMap(
      (
        joint: IAutoMoviePhysicalJoint | undefined,
      ): IAutoMoviePhysicalJoint[] => (joint === undefined ? [] : [joint]),
    )
    .reverse();
  const descendants: string[][] = joints.map(
    (joint: (typeof joints)[number]): string[] => {
      const bones: string[] = [];
      const pending: string[] = [joint.child];
      while (pending.length) {
        const bone: string = pending.pop()!;
        if (bones.includes(bone)) continue;
        bones.push(bone);
        for (const link of fixed.profile.joints)
          if (link.parent === bone) pending.push(link.child);
      }
      return bones;
    },
  );
  const chain: readonly ISolvePhysicalChainTargetJoint[] = joints.map(
    (joint, index): ISolvePhysicalChainTargetJoint => ({
      joint,
      project:
        prepareProjectPhysicalJointRotation(joint),
      set: prepareSetPhysicalTargetJointRotation(
        joint,
        descendants[index]!,
      ),
      axes: joint.axes
        .filter((axis): boolean => !(axis.maximum <= axis.minimum))
        .map((axis): ISolvePhysicalChainTargetAxis => {
          const unit: IAutoMovieVector3 = {
            x: axis.axis === "x" ? 1 : 0,
            y: axis.axis === "y" ? 1 : 0,
            z: axis.axis === "z" ? 1 : 0,
          };
          return {
            unit,
            turn: prepareAxisAngle(unit),
          };
        }),
    }),
  );
  function gap(
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
    goal: IAutoMovieVector3,
  ): number {
    return length(
      subtract(tipOf(targets[endpoint]!), goal),
    );
  }
  // A rotation about one free axis can create a locked quaternion coordinate
  // or move another free coordinate outside its box. Admit all of them.
  function rotated(
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
    { joint, project, set }: ISolvePhysicalChainTargetJoint,
    turn: IAutoMovieQuaternion,
  ): Record<string, IAutoMovieRigidTransform> {
    const parent: IAutoMovieRigidTransform = targets[joint.parent]!;
    const child: IAutoMovieRigidTransform = targets[joint.child]!;
    const frame: IAutoMovieRigidTransform["rotation"] =
      multiply(
        parent.rotation,
        joint.parentFrame.rotation,
      );
    const relative: IAutoMovieRigidTransform["rotation"] =
      multiply(
        inverse(frame),
        multiply(
          child.rotation,
          joint.childFrame.rotation,
        ),
      );
    return set(
      targets,
      project(multiply(turn, relative)),
    );
  }
  return (
    moment: Pick<
      IAutoMovieSolvePhysicalChainTarget.IInput,
      "targets" | "goal"
    >,
  ): IAutoMovieSolvePhysicalChainTarget.IResult => {
    let targets: Record<string, IAutoMovieRigidTransform> = {
      ...moment.targets,
    };
  // A goal already within tolerance is met: the straight-chain seed is not
  // run for it. Near a straight chain the exact two-bone answer to a gap d
  // is a bend of sqrt(2 d / length), so seeding a sub-tolerance gap would
  // turn rounding-sized residuals into a large joint step.
    let residual: number = gap(targets, moment.goal);
    if (residual > fixed.tolerance) {
    // The seed reads the targets its own turns moved.
      const seeded: Record<string, IAutoMovieRigidTransform> = targets;
      seed({
        targets: seeded,
        goal: moment.goal,
        rotate: (joint, axis, request): void => {
          Object.assign(
            seeded,
            rotated(
              seeded,
              chain[joints.indexOf(joint)]!,
              seedTurn[axis.axis]((request * 180) / Math.PI),
            ),
          );
        },
      });
      residual = gap(targets, moment.goal);
    }
    for (
    let iteration: number = 0;
    iteration < fixed.iterations && residual > fixed.tolerance;
    iteration++
  ) {
    // One damped least-squares step over every free coordinate of the chain
    // (Buss 2004, "Introduction to Inverse Kinematics with Jacobian Transpose,
    // Pseudoinverse and Damped Least Squares methods", Section 5): each
    // column is the axis's world direction crossed with the endpoint's lever
    // from its pivot, and dtheta = J^T (J J^T + lambda^2 I)^-1 r. The damping
    // follows the smallest singular value sigma (Nakamura and Hanafusa 1986,
    // "Inverse kinematic solutions with singularity robustness for robot
    // manipulator control", eq. 26): zero while sigma >= epsilon, else
    // lambda_max^2 (1 - (sigma / epsilon)^2), so a straightening chain whose
    // stretch row vanishes still steps along it instead of stalling.
      const tip: IAutoMovieVector3 = tipOf(targets[endpoint]!);
      const error: IAutoMovieVector3 = subtract(
        moment.goal,
        tip,
      );
      const columns: ISolvePhysicalChainTargetColumn[] = [];
      let scale: number = 0;
      for (const link of chain) {
        const { joint } = link;
        const parent: IAutoMovieRigidTransform = targets[joint.parent]!;
        const frame: IAutoMovieRigidTransform["rotation"] =
        multiply(
          parent.rotation,
          joint.parentFrame.rotation,
        );
        const pivot: IAutoMovieVector3 = add(
          parent.position,
          rotateVector(
            parent.rotation,
            joint.parentFrame.position,
          ),
        );
        const lever: IAutoMovieVector3 = subtract(
          tip,
          pivot,
        );
        scale = Math.max(scale, length(lever));
        for (const { unit, turn } of link.axes) {
          const direction: IAutoMovieVector3 =
          rotateVector(frame, unit);
          columns.push({
            link,
            turn,
            column: cross(direction, lever),
          });
        }
      }
      if (columns.length === 0 || scale <= 0) break;
      const m: number[][] = [0, 1, 2].map((i: number): number[] =>
      [0, 1, 2].map((j: number): number =>
        columns.reduce(
          (sum: number, entry): number =>
            sum +
            component(entry.column, i) *
              component(entry.column, j),
          0,
        ),
      ),
    );
      const sigma: number = Math.sqrt(Math.max(0, smallestEigenvalue(m)));
      const epsilon: number = DAMPING_THRESHOLD * scale;
      const lambda: number =
      sigma >= epsilon
        ? 0
        : DAMPING_MAXIMUM * scale * Math.sqrt(1 - (sigma / epsilon) ** 2);
      for (let i: number = 0; i < 3; i++) {
        const row: number[] = m[i]!;
        row[i] = row[i]! + lambda * lambda;
      }
      const y: IAutoMovieVector3 | undefined = solve3(m, error);
      if (!y) break;
      const steps: number[] = columns.map((entry): number =>
        dot(entry.column, y),
      );
      const largest: number = Math.max(...steps.map(Math.abs));
      const shrink: number = largest > MAXIMUM_STEP
        ? MAXIMUM_STEP / largest
        : 1;
      for (const [i, { link, turn }] of columns.entries())
      targets = rotated(
        targets,
        link,
        turn((steps[i]! * shrink * 180) / Math.PI),
      );
      residual = gap(targets, moment.goal);
    }
    return { targets, residual };
  };
}
