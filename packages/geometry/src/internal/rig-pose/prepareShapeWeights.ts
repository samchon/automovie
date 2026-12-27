import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelOutput,
} from "@automovie/interface";

import { prepareEvaluateDrivenCurve } from "../scene-graph/resolve/prepareEvaluateDrivenCurve";
import type { IPosedRig } from "./IPosedRig";
import type { IRigPoser } from "./IRigPoser";
import type { IRigValueReader } from "./IRigValueReader";
import type { ITargetShare } from "./ITargetShare";
import { listTargetShares } from "./listTargetShares";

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
  const groups: Map<ITurns, number> = new Map();
  const readers: readonly IWeightsReader[] = targets.map((
    { weight },
    index,
  ): IWeightsReader => {
    if (!weight) {
      const own: readonly ITargetShare[] = shares[index]!;
      return ({ values }) =>
        own.reduce((sum, { channel, factor }) => sum + factor * values[channel]!, 0);
    }
    const factors: readonly IWeightsReader[] = weight.factors.map((
      { coordinate, curve },
    ): IWeightsReader => {
      const value: IRigValueReader | null = valueOf(coordinate);
      const evaluate = prepareEvaluateDrivenCurve(curve);
      if (value === null) return (): number => evaluate(0);
      if (!value.reading) return (posed): number => evaluate(value(posed));
      const { angles, axis } = value.reading;
      const slot: number = groups.get(angles) ?? groups.size;
      groups.set(angles, slot);
      return (posed, readings): number =>
        evaluate((readings[slot] ??= angles(posed))[axis]!);
    });
    return (posed, readings): number => {
      let product: number = 1;
      for (const factor of factors) {
        // Without this a zero could take the sign of a later factor.
        if (product === 0) return 0;
        product *= factor(posed, readings);
      }
      return product === 0 ? 0 : product;
    };
  });
  return (posed) => {
    // Only the factors reached by this evaluation need an angle decomposition.
    const readings: (readonly number[])[] = [];
    return readers.map((read) => read(posed, readings));
  };
}
type ITurns = (pose: IPosedRig) => readonly number[];

type IWeightsReader = (
  pose: IPosedRig,
  readings: (readonly number[])[],
) => number;
