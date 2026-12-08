import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import type { AutoMovieEngineMotionKinematics } from "../../../motion/AutoMovieEngineMotionKinematics";
import type { IReference } from "./IReference";

/**
 * Query-local reference rotations and weight; neither belongs to the fixed
 * source rig.
 */
export function prepareChainFitReferences(
  props: Pick<IAutoMovieFitChainToTargetProps, "chain" | "restFrames">,
  rig: Pick<AutoMovieEngineMotionKinematics.IHingedChainFitRig, "composer">,
  reference: IReference,
): Pick<
  AutoMovieEngineMotionKinematics.IHingedChainFitRig,
  "reference" | "referenceWeight"
> {
  const { upper: upperBone, lower: lowerBone } = props.chain;
  function rotationOf(
    bone: typeof upperBone,
    joint: IAutoMovieJointPose | undefined,
  ): IAutoMovieQuaternion | null {
    return joint === undefined
      ? null
      : AutoMovieEngineQuaternion.normalize(
          rig.composer(bone, props.restFrames?.[bone])(joint),
        );
  }
  const upper: IAutoMovieQuaternion | null = rotationOf(
    upperBone,
    reference.upper,
  );
  const lower: IAutoMovieQuaternion | null = rotationOf(
    lowerBone,
    reference.lower,
  );
  const weight: number = reference.weight;
  return {
    reference: (bone): IAutoMovieQuaternion | null =>
      bone === upperBone ? upper : lower,
    referenceWeight:
      weight < 0
        ? (): never => {
            throw new Error(
              `fitChainToTarget referenceWeight must be non-negative, but was ${weight}`,
            );
          }
        : (): number => weight,
  };
}
