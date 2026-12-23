import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { authoredLimit } from "./authoredLimit";

/**
 * A draw in which every size without a published figure holds an authored
 * reference until the author states another.
 *
 * @param draw The family's own draw, whose limits and values win.
 * @param reference The authored figure of each such dimension; one left
 *   undefined is none of them.
 * @returns The draw, which admits any positive value for each of them.
 */
export function withReference<D extends string>(
  draw: IAutoMovieModelDraw<D>,
  reference: Readonly<Partial<Record<D, number>>>,
): IAutoMovieModelDraw<D> {
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
  const fixed: Partial<Record<D, number>> = {};
  for (const key of Object.keys(reference) as D[]) {
    if (reference[key] === undefined) continue;
    limits[key] = authoredLimit(draw.units[key], `The object has a ${key}.`);
    fixed[key] = reference[key];
  }
  for (const key of Object.keys(draw.units) as D[]) {
    const stated: number | undefined = draw.fixed?.[key];
    if (stated !== undefined) fixed[key] = stated;
  }
  return { ...draw, fixed, limits: { ...limits, ...draw.limits } };
}
