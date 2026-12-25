import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { authoredLimit } from "./authoredLimit";

/**
 * The limit of one measurement the author must state, between zero and another
 * measurement of the same object, neither included.
 *
 * @param unit The measurement's unit.
 * @param maximum The measurement it stays below.
 * @param reason The geometric reason it does.
 * @returns The limit of the dimension.
 */
export function limitWithin<D extends string>(
  unit: AutoMovieModelUnit,
  maximum: D,
  reason: string,
): IAutoMovieModelLimit<D> {
  return { ...authoredLimit<D>(unit, reason), maximum, open: "both" };
}
