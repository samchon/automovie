import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelOutput,
} from "@automovie/interface";

import type { IPosedRig } from "./IPosedRig";
import type { IRigPoser } from "./IRigPoser";
import type { ITargetShare } from "./ITargetShare";
import { listTargetShares } from "./listTargetShares";
import { prepareSharedWeights } from "./prepareSharedWeights";

/**
 * Prepare the weights of the morph targets of one mesh for the poses of a rig.
 *
 * A target with a `weight` takes the product of its factors. Any other one takes the sum of what
 * the channels add to it, as `listTargetShares` lists it. What the rig does not have reads zero.
 *
 * @param outputs What the model states of its channels. Absent, each moves the target of its name.
 */
export function prepareShapeWeights(
  targets: readonly Pick<IAutoMovieMeshMorphTarget, "name" | "weight">[],
  { rig, valueOf }: Pick<IRigPoser, "rig" | "valueOf">,
  outputs?: readonly Pick<IAutoMovieModelOutput, "channel" | "factor" | "to">[],
): (posed: IPosedRig) => number[] {
  if (targets.length === 0) return () => [];
  if (targets.every(({ weight }) => weight)) return prepareSharedWeights(targets, valueOf, []);
  const shares: readonly (readonly ITargetShare[])[] = listTargetShares(
    targets.map(({ name }) => name),
    rig,
    outputs,
  );
  return prepareSharedWeights(targets, valueOf, shares);
}
