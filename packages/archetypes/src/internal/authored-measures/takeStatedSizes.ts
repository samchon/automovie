import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelChoice,
  IAutoMovieModelDraw,
  IAutoMovieModelFigures,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { authoredLimit } from "./authoredLimit";

/**
 * A draw whose published ranges are only what a seed draws from: a size the
 * author states takes any positive value, inside the range or not.
 *
 * A range that begins at zero or below it keeps that side: there a stated size
 * may be zero, or fall below it. A count stays a whole number. What an option
 * itself fixes, such as its author's measure of one model, is stated there.
 *
 * @param draw The family's own draw, in which a published range reports a stated size outside it.
 * @returns The draw, in which a stated size has a limit in its range's place.
 */
export function takeStatedSizes<D extends string>(
  draw: IAutoMovieModelDraw<D>,
): IAutoMovieModelDraw<D> {
  const stated: ReadonlySet<D> = new Set(
    (Object.keys(draw.units) as D[]).filter(
      (key) => draw.fixed?.[key] !== undefined,
    ),
  );
  return { ...draw, ...opened<D>(draw, draw.units, stated, new Set()) };
}

/** What a draw and each of its options hold of ranges. */
type Level<D extends string> = Pick<
  IAutoMovieModelOption<D>,
  "bands" | "limits" | "choices" | "fixed"
>;

/**
 * Open the ranges of one level and of the options below it.
 *
 * An inner range replaces an outer one, while a draw takes one limit for a
 * dimension along its options, so a dimension the levels above already bound
 * loses its range here and gets no second limit.
 */
function opened<D extends string>(
  level: Level<D>,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  outer: ReadonlySet<D>,
  above: ReadonlySet<D>,
): Omit<Level<D>, "fixed"> {
  const stated: ReadonlySet<D> = new Set([
    ...outer,
    ...(Object.keys(level.fixed ?? {}) as D[]).filter(
      (key) => level.fixed?.[key] !== undefined,
    ),
  ]);
  const bands: Partial<
    Record<D, IAutoMovieModelBand | IAutoMovieModelFigures<D>>
  > = {};
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {
    ...level.limits,
  };
  const bounded: Set<D> = new Set(above);
  for (const key of Object.keys(limits) as D[])
    if (limits[key] !== undefined) bounded.add(key);
  for (const key of Object.keys(level.bands ?? {}) as D[]) {
    const band:
      | IAutoMovieModelBand
      | IAutoMovieModelFigures<D>
      | undefined = level.bands?.[key];
    if (band === undefined) continue;
    if (!stated.has(key)) {
      bands[key] = band;
      continue;
    }
    if (bounded.has(key)) continue;
    limits[key] = limitOf<D>(key, units[key], band);
    bounded.add(key);
  }
  const { choices } = level;
  return {
    ...(level.bands === undefined ? {} : { bands }),
    ...(Object.keys(limits).length === 0 ? {} : { limits }),
    ...(choices === undefined
      ? {}
      : {
          choices: Object.fromEntries(
            Object.entries(choices).map(
              ([axis, choice]): [string, IAutoMovieModelChoice<D>] => [
                axis,
                {
                  ...choice,
                  options: Object.fromEntries(
                    Object.entries(choice.options).map(
                      ([name, option]): [string, IAutoMovieModelOption<D>] => [
                        name,
                        { ...option, ...opened<D>(option, units, stated, bounded) },
                      ],
                    ),
                  ),
                },
              ],
            ),
          ),
        }),
  };
}

/** What a stated size may be: above zero, unless its range says otherwise. */
function limitOf<D extends string>(
  key: D,
  unit: AutoMovieModelUnit,
  band: IAutoMovieModelBand | IAutoMovieModelFigures<D>,
): IAutoMovieModelLimit<D> {
  const source = `The object has a ${key}.`;
  if (!("minimum" in band)) return authoredLimit<D>(unit, source);
  return {
    ...(band.minimum > 0
      ? authoredLimit<D>(unit, source)
      : {
          required: true,
          minimum: band.minimum === 0 ? 0 : null,
          maximum: null,
          unit,
          source,
        }),
    ...(band.whole === true ? { whole: true } : {}),
  };
}
