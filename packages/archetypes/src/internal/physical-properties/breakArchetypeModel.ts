import { AutoMovieCoreCompiledModel } from "@automovie/core";
import type { IAutoMovieCompiledModel } from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFracture } from "../../models/core/AutoMovieArchetypeFracture";

/** The remainder and the fragments of a hit, each as an archetype. */
export function breakArchetypeModel<
  Id extends string,
  Dimension extends string,
  Physical extends IAutoMovieCompiledModel.IMassProperties | null,
>(
  rest: AutoMovieArchetype.IProps<Id, Dimension, Physical>,
  hit: AutoMovieArchetypeFracture.IHit,
): AutoMovieArchetype.IAdmission<
  AutoMovieArchetypeFracture.IPieces<Id, Dimension> | null
> {
  const split = AutoMovieCoreCompiledModel.split<Id, Dimension>(rest, hit);
  if (!split.success) return split;
  if (split.value === null) return { ...split, value: null };
  // Only a model with mass breaks, and each of its pieces has mass.
  const piece = (
    model: IAutoMovieCompiledModel<Id, Dimension>,
  ): AutoMovieArchetype<Id, Dimension> =>
    new AutoMovieArchetype(model as AutoMovieArchetype.IProps<Id, Dimension>);
  return {
    ...split,
    value: {
      remainder:
        split.value.remainder === null ? null : piece(split.value.remainder),
      fragments: split.value.fragments.map(({ id, model }) => ({
        id,
        archetype: piece(model),
      })),
      velocity: split.value.velocity,
      angularVelocity: split.value.angularVelocity,
    },
  };
}
