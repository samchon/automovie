import type {
  IAutoMovieJointPose,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareEvaluateDrivenCurve } from "../scene-graph/resolve/prepareEvaluateDrivenCurve";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";

export function prepareMorphTargetWeights(
  targets: readonly Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[],
): (pose: IAutoMoviePose) => (number | undefined)[] {
  const weights: ((
    joints: readonly (IAutoMovieJointPose | undefined)[],
  ) => number | undefined)[] = targets.map(
    ({
      driver,
    }: Pick<IAutoMovieMeshMorphTarget, "name" | "driver">): ((
      joints: readonly (IAutoMovieJointPose | undefined)[],
    ) => number | undefined) => {
      if (driver === undefined || driver === null)
        return (): undefined => undefined;
      const bone: number = BONE_INDEX[driver.bone];
      const weight = prepareEvaluateDrivenCurve(driver.curve);
      return (joints: readonly (IAutoMovieJointPose | undefined)[]): number =>
        weight(joints[bone]?.[driver.axis] ?? 0);
    },
  );
  return (pose: IAutoMoviePose): (number | undefined)[] => {
    const joints: (IAutoMovieJointPose | undefined)[] = [];
    for (const joint of pose.joints) joints[BONE_INDEX[joint.bone]] = joint;
    return weights.map(
      (
        weight: (
          joints: readonly (IAutoMovieJointPose | undefined)[],
        ) => number | undefined,
      ): number | undefined => weight(joints),
    );
  };
}
