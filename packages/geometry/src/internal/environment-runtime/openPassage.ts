import type {
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";

/**
 * The widest way that solids leave through a clear opening, across at `x` about `z` and
 * up to `y`: `clear` itself where none stands in it, `null` where the way is no wider than
 * with the solids `closed`. A gap beside a shut leaf is therefore no way through.
 */
export function openPassage(
  clear: IAutoMovieVector3, covers: readonly IAutoMovieModelProducts.IExtent[],
  closed: readonly IAutoMovieModelProducts.IExtent[],
): IAutoMovieVector3 | null {
  const eps: number = placeWeldDistance([
    clear,
    ...[...covers, ...closed].flatMap(({ min, max }) => [min, max]),
  ]);
  const passage: IAutoMovieVector3 = widest(covers);
  return passage === clear || passage.x > widest(closed).x + eps
    ? passage
    : null;

  function widest(
    solids: readonly IAutoMovieModelProducts.IExtent[],
  ): IAutoMovieVector3 {
    const whole: readonly [number, number] = [
      clear.z - clear.x / 2,
      clear.z + clear.x / 2,
    ];
    let ways: (readonly [number, number])[] = [whole];
    for (const { min, max } of solids) {
      if (max.y <= eps || min.y >= clear.y - eps) continue;
      ways = ways.flatMap((way) => max.x <= way[0] + eps || min.x >= way[1] - eps ? [way] :
        [[way[0], min.x] as const, [max.x, way[1]] as const].filter((
          [from, to],
        ) => to - from > eps));
    }
    if (ways[0] === whole) return clear;
    let best: IAutoMovieVector3 = { x: 0, y: clear.y, z: clear.z };
    for (const [from, to] of ways)
      if (to - from > best.x)
      best = { x: to - from, y: clear.y, z: (from + to) / 2 };
    return best;
  }
}
