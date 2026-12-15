import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import type { AutoMovieCoreMotionKinematics } from "../../../motion/evaluation/AutoMovieCoreMotionKinematics";
import type { IReference } from "./IReference";

/**
 * Query-local reference rotations and weight; neither belongs to the fixed
 * source rig.
 */
export function prepareChainFitReferences(
  props: Pick<IAutoMovieFitChainToTargetProps, "chain" | "restFrames">,
  rig: Pick<AutoMovieCoreMotionKinematics.IHingedChainFitRig, "composer">,
  reference: IReference,
): Pick<
  AutoMovieCoreMotionKinematics.IHingedChainFitRig,
  "reference" | "referenceWeight"
> {
  const { upper: upperBone, lower: lowerBone } = props.chain;
  function rotationOf(
    bone: typeof upperBone,
    joint: IAutoMovieJointPose | undefined,
  ): IAutoMovieQuaternion | null {
    return joint === undefined
      ? null
      : AutoMovieCoreQuaternion.normalize(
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
