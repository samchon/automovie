import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { holdOf } from "./holdOf";

/**
 * What a relation holds in each direction as a place of its second frame in the first one.
 *
 * It is what `holdOf` gives, but for two surfaces that rest on each other. What these hold along their
 * plane is a slip, and here stands the place at which they came to rest.
 */
export function placesOfHold(
  staging: IAutoMovieResolvedStaging,
  relation: number,
): AutoMovieResolvedNumbers<IAutoMovieDirections> {
  const hold: AutoMovieResolvedNumbers<IAutoMovieDirections> = holdOf(
    staging,
    relation,
  );
  const [x, z] = staging.statements[relation]!.rests ?? [null, null];
  return {
    ...hold,
    ...(x === null ? {} : { x: { type: "held", value: x } }),
    ...(z === null ? {} : { z: { type: "held", value: z } }),
  };
}
