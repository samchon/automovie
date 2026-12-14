import { AutoMovieCoreRandom } from "@automovie/core";
import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IArchetypeDrawState } from "./IArchetypeDrawState";

/** Start an independent draw session's seed and mutable result records. */
export function createArchetypeDrawState<Dimension extends string>(
  archetype: string,
  units: Readonly<Record<Dimension, AutoMovieArchetypeDrawSession.Unit>>,
  seed: number | undefined,
  fixed: NoInfer<Partial<Record<Dimension, number | undefined>>> = {},
  errors?: IAutoMovieArchetypeError[],
): IArchetypeDrawState<Dimension> {
  const root: string | null =
    seed === undefined
      ? null
      : AutoMovieCoreRandom.deriveSeed(String(seed), "archetype", archetype);
  return {
    units,
    root,
    fixed,
    errors,
    values: {},
    bands: {},
    models: {},
    figures: {},
    given: {},
  };
}
