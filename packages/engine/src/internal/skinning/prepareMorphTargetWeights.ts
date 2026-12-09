import type {
  IAutoMovieJointPose,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMorphTargetDriverFactor,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareEvaluateDrivenCurve } from "../scene-graph/resolve/prepareEvaluateDrivenCurve";
import { BONE_COUNT } from "../skeleton-bones/BONE_COUNT";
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
      const primaryAxis: "flexion" | "abduction" | "twist" = driver.axis;
      const primaryWeight: (angle: number) => number =
        prepareEvaluateDrivenCurve(driver.curve);
      const extraFactors: readonly {
        bone: number;
        axis: "flexion" | "abduction" | "twist";
        evaluate: (angle: number) => number;
      }[] = (driver.factors ?? []).map(
        (
          factor: IAutoMovieMorphTargetDriverFactor,
        ): {
          bone: number;
          axis: "flexion" | "abduction" | "twist";
          evaluate: (angle: number) => number;
        } => ({
          bone: BONE_INDEX[factor.bone],
          axis: factor.axis,
          evaluate: prepareEvaluateDrivenCurve(factor.curve),
        }),
      );
      if (extraFactors.length === 0)
        return (joints: readonly (IAutoMovieJointPose | undefined)[]): number =>
          primaryWeight(joints[bone]?.[primaryAxis] ?? 0);
      return (joints: readonly (IAutoMovieJointPose | undefined)[]): number => {
        let product: number = primaryWeight(joints[bone]?.[primaryAxis] ?? 0);
        if (product === 0) return 0;
        for (let i: number = 0; i < extraFactors.length; ++i) {
          const factor = extraFactors[i]!;
          product *= factor.evaluate(joints[factor.bone]?.[factor.axis] ?? 0);
          if (product === 0) return 0;
        }
        return product;
      };
    },
  );
  const jointScratch: (IAutoMovieJointPose | undefined)[] = new Array<
    IAutoMovieJointPose | undefined
  >(BONE_COUNT).fill(undefined);
  return (pose: IAutoMoviePose): (number | undefined)[] => {
    jointScratch.fill(undefined);
    for (let i: number = 0; i < pose.joints.length; ++i) {
      const joint: IAutoMovieJointPose = pose.joints[i]!;
      jointScratch[BONE_INDEX[joint.bone]] = joint;
    }
    const result: (number | undefined)[] = new Array<number | undefined>(
      weights.length,
    );
    for (let i: number = 0; i < weights.length; ++i)
      result[i] = weights[i]!(jointScratch);
    return result;
  };
}
