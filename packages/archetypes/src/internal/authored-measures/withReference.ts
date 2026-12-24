import type {
  IAutoMovieModelChoice,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { authoredLimit } from "./authoredLimit";

/**
 * A draw in which every size without a published figure holds an authored
 * reference until the author states another.
 *
 * A size that the chosen option bounds by itself keeps that bound alone, since a
 * draw takes one limit for a measurement; the reference then only fills it in.
 *
 * @param draw The family's own draw, whose limits and values win.
 * @param reference The authored figure of each such dimension; one left
 *   undefined is none of them.
 * @returns The draw, which admits any positive value for each of them that
 *   neither the draw nor its chosen option bounds.
 */
export function withReference<D extends string>(
  draw: IAutoMovieModelDraw<D>,
  reference: Readonly<Partial<Record<D, number>>>,
): IAutoMovieModelDraw<D> {
  const bounded: Set<string> = new Set();
  boundedByChoice(draw.choices, bounded);
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
  const fixed: Partial<Record<D, number>> = {};
  for (const key of Object.keys(reference) as D[]) {
    if (reference[key] === undefined) continue;
    if (!bounded.has(key))
      limits[key] = authoredLimit(draw.units[key], `The object has a ${key}.`);
    fixed[key] = reference[key];
  }
  for (const key of Object.keys(draw.units) as D[]) {
    const stated: number | undefined = draw.fixed?.[key];
    if (stated !== undefined) fixed[key] = stated;
  }
  return { ...draw, fixed, limits: { ...limits, ...draw.limits } };
}

/**
 * Collect the dimensions that the chosen options bound. An axis without a chosen
 * option may take any of its options, so each of them counts.
 */
function boundedByChoice<D extends string>(
  choices: Readonly<Record<string, IAutoMovieModelChoice<D>>> | undefined,
  bounded: Set<string>,
): void {
  for (const choice of Object.values(choices ?? {})) {
    const options: readonly (IAutoMovieModelOption<D> | undefined)[] =
      choice.value === undefined
        ? Object.values(choice.options)
        : [choice.options[choice.value]];
    for (const option of options) {
      for (const [key, limit] of Object.entries(option?.limits ?? {}))
        if (limit !== undefined) bounded.add(key);
      boundedByChoice(option?.choices, bounded);
    }
  }
}
