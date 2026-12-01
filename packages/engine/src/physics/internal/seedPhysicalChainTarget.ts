import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieRigidTransform,
  IAutoMovieSeedPhysicalChainTarget,
  IAutoMovieTwoBoneArticulation,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  twoBoneChainArticulationKinematicsChains,
} from "../../kinematics/internal/twoBoneChainArticulationKinematicsChains";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Seed a straight-chain singularity with the shared triangle solver, through
 * bounded coordinates only.
 */
export function seedPhysicalChainTarget(
  input: IAutoMovieSeedPhysicalChainTarget.IInput,
): void {
  const distinct: string[] = [];
  for (const bone of input.chain)
    if (
      !distinct.length ||
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(point(bone), point(distinct.at(-1)!)),
      ) > input.tolerance
    )
      distinct.push(bone);
  const endpoint: IAutoMovieVector3 = AutoMovieEnginePhysics.physicalSupportPoint(
    input.targets[input.chain.at(-1)!]!,
    input.localPoint,
  );
  const virtual: boolean =
    distinct.length === 2 &&
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(endpoint, point(distinct[1]!)),
    ) > input.tolerance;
  if (distinct.length < 3 && !virtual) return;
  const first: string = distinct[0]!;
  const middle: string = distinct[1]!;
  const tip: string | undefined = virtual ? undefined : distinct[2]!;
  const tipPoint: IAutoMovieVector3 = tip ? point(tip) : endpoint;
  const upper: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    point(middle),
    point(first),
  );
  const lower: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    tipPoint,
    point(middle),
  );
  if (
    AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(upper, lower)) >
    input.tolerance ** 2
  )
    return;
  const joint: IAutoMoviePhysicalJoint | undefined = input.profile.joints.find(
    (candidate: (typeof input.profile.joints)[number]): boolean =>
      candidate.child === middle,
  );
  if (!joint?.axes.length) return;
  const frame: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.multiply(
      input.targets[joint.parent]!.rotation,
      joint.parentFrame.rotation,
    );
  const goal: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    input.goal,
    AutoMovieEngineVector3.subtract(endpoint, tipPoint),
  );
  const plane: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    AutoMovieEngineVector3.subtract(goal, point(first)),
    upper,
  );
  const axes: ISeedPhysicalChainTargetAx[] = joint.axes
    .map(
      (
        axis: (typeof joint.axes)[number],
      ): {
        axis: IAutoMoviePhysicalJointAxis;
        direction: IAutoMovieVector3;
        score: number;
      } => {
        const direction: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(frame, {
            x: axis.axis === "x" ? 1 : 0,
            y: axis.axis === "y" ? 1 : 0,
            z: axis.axis === "z" ? 1 : 0,
          });
        return {
          axis,
          direction,
          score:
            AutoMovieEngineVector3.length(plane) > 0
              ? Math.abs(AutoMovieEngineVector3.dot(direction, plane))
              : axis.maximum - axis.minimum,
        };
      },
    )
    .sort(
      (
        a: {
          axis: IAutoMoviePhysicalJointAxis;
          direction: IAutoMovieVector3;
          score: number;
        },
        b: {
          axis: IAutoMoviePhysicalJointAxis;
          direction: IAutoMovieVector3;
          score: number;
        },
      ): number => b.score - a.score,
    );
  const chosen: (typeof axes)[number] = axes[0]!;
  const originalUpper: IAutoMovieRigidTransform["rotation"] = {
    ...input.targets[first]!.rotation,
  };
  const originalLower: IAutoMovieRigidTransform["rotation"] = {
    ...input.targets[middle]!.rotation,
  };
  const originalTip: IAutoMovieRigidTransform["rotation"] | undefined = tip
    ? { ...input.targets[tip]!.rotation }
    : undefined;
  const solution: IAutoMovieTwoBoneArticulation | null =
    twoBoneChainArticulationKinematicsChains.run({
      upper: { worldPosition: point(first), worldRotation: originalUpper },
      lower: { worldPosition: point(middle), worldRotation: originalLower },
      end: tipPoint,
      target: goal,
      bendNormal: AutoMovieEngineVector3.scale(
        chosen.direction,
        chosen.axis.maximum >= -chosen.axis.minimum ? -1 : 1,
      ),
    });
  if (!solution) return;
  const upperWorld: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.multiply(originalUpper, solution.upper);
  const delta: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.multiply(
      upperWorld,
      AutoMovieEngineQuaternion.inverse(originalUpper),
    );
  fit(first, upperWorld);
  fit(
    middle,
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(delta, originalLower),
      solution.lower,
    ),
  );
  if (tip && originalTip) fit(tip, originalTip);

  /*
   * Resolve actual anchors, including off-centre primitive origins.
   */
  function point(bone: string): IAutoMovieVector3 {
    return AutoMovieEnginePhysics.physicalJointPoint(input.profile, bone, input.targets);
  }

  /*
   * Project the analytic orientation through only the declared bounded motor
   * axes.
   */
  function fit(
    bone: string,
    world: IAutoMovieRigidTransform["rotation"],
  ): void {
    const targetJoint: IAutoMoviePhysicalJoint | undefined =
      input.profile.joints.find(
        (candidate: (typeof input.profile.joints)[number]): boolean =>
          candidate.child === bone,
      );
    if (!targetJoint) return;
    for (let pass: number = 0; pass < 3; pass++)
      for (const axis of targetJoint.axes) {
        const parentFrame: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEngineQuaternion.multiply(
            input.targets[targetJoint.parent]!.rotation,
            targetJoint.parentFrame.rotation,
          );
        const inverse: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEngineQuaternion.inverse(parentFrame);
        const current: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEngineQuaternion.multiply(
            inverse,
            AutoMovieEngineQuaternion.multiply(
              input.targets[bone]!.rotation,
              targetJoint.childFrame.rotation,
            ),
          );
        const desired: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEngineQuaternion.multiply(
            inverse,
            AutoMovieEngineQuaternion.multiply(
              world,
              targetJoint.childFrame.rotation,
            ),
          );
        const angle: number =
          2 * Math.atan2(desired[axis.axis], desired.w) -
          2 * Math.atan2(current[axis.axis], current.w);
        input.rotate(
          targetJoint,
          axis,
          Math.atan2(Math.sin(angle), Math.cos(angle)),
        );
      }
  }
}

interface ISeedPhysicalChainTargetAx {
  axis: IAutoMoviePhysicalJointAxis;
  direction: IAutoMovieVector3;
  score: number;
}
