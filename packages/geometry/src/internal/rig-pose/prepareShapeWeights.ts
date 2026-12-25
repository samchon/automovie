import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelOutput,
} from "@automovie/interface";

import { prepareEvaluateDrivenCurve } from "../scene-graph/resolve/prepareEvaluateDrivenCurve";
import type { IPosedRig } from "./IPosedRig";
import type { IRigPoser } from "./IRigPoser";
import type { ITargetShare } from "./ITargetShare";
import { listTargetShares } from "./listTargetShares";

const ZERO = (): number => 0;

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
  const shares: readonly (readonly ITargetShare[])[] = listTargetShares(
    targets.map(({ name }) => name),
    rig,
    outputs,
  );
  const readers: readonly ((posed: IPosedRig) => number)[] = targets.map(({ weight }, index) => {
    if (!weight) {
      const own: readonly ITargetShare[] = shares[index]!;
      return ({ values }) =>
        own.reduce((sum, { channel, factor }) => sum + factor * values[channel]!, 0);
    }
    const factors = weight.factors.map(({ coordinate, curve }) => {
      const value = valueOf(coordinate) ?? ZERO;
      const evaluate = prepareEvaluateDrivenCurve(curve);
      return (posed: IPosedRig): number => evaluate(value(posed));
    });
    return (posed): number => {
      let product: number = 1;
      for (const factor of factors) {
        // Without this a zero could take the sign of a later factor.
        if (product === 0) return 0;
        product *= factor(posed);
      }
      return product === 0 ? 0 : product;
    };
  });
  return (posed) => readers.map((read) => read(posed));
}
