import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { authoredLimit } from "./authoredLimit";

/**
 * Sizes that a norm or a maker publishes and an author may state in their place.
 *
 * A dimension the author states takes any positive value. One the author leaves
 * out is drawn from its published range.
 *
 * @param published The published range of each dimension.
 * @param units The family's units.
 * @param stated The author's values.
 * @returns The bands and the limits of a draw or of one of its options.
 */
export function statedOrPublished<D extends string>(
  published: Readonly<Partial<Record<D, IAutoMovieModelBand>>>,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  stated: Readonly<Partial<Record<D, number | undefined>>>,
): Pick<IAutoMovieModelOption<D>, "bands" | "limits"> {
  const keys = (Object.keys(published) as D[]).filter((key) => published[key] !== undefined);
  return {
    bands: Object.fromEntries(
      keys.flatMap((key) => (stated[key] === undefined ? [[key, published[key]]] : [])),
    ) as Partial<Record<D, IAutoMovieModelBand>>,
    limits: Object.fromEntries(
      keys.flatMap((key) => (stated[key] === undefined
        ? []
        : [[key, authoredLimit<D>(units[key], `The object has a ${key}.`)]])),
    ) as Partial<Record<D, IAutoMovieModelLimit<D>>>,
  };
}
