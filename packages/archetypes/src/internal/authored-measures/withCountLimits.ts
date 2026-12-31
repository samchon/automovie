import type { IAutoMovieModelDraw } from "@automovie/interface";

import { MOST_COPIES } from "./MOST_COPIES";
import { countLimit } from "./countLimit";

/**
 * Keep the original number of each keyed group in the draw, including when
 * an invalid count left the group empty during declaration.
 */
export function withCountLimits<D extends string>(
  draw: IAutoMovieModelDraw<D>,
  groups: readonly (readonly [name: string, count: number, least: number, reason: string])[],
): IAutoMovieModelDraw<D> {
  if (groups.length === 0) return draw;
  return {
    ...draw,
    units: { ...draw.units, ...Object.fromEntries(groups.map(([name]) => [name, ""])) },
    fixed: Object.assign({}, draw.fixed, Object.fromEntries(groups.map(([name, count]) => [name, count]))),
    limits: Object.assign(
      {},
      draw.limits,
      Object.fromEntries(groups.map(([name, , least, reason]) =>
        [name, countLimit<D>(least, reason, MOST_COPIES)],
      )),
    ),
  };
}
