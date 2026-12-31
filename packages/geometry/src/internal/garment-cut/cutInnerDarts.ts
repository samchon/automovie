import type {
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { placeInRing } from "../planar-outline/placeInRing";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import type { ICutStitch } from "./ICutStitch";
import { cutCross } from "./cutCross";
import { cutLegShares } from "./cutLegShares";
import { cutLength } from "./cutLength";
import { prepareCutStation } from "./prepareCutStation";

/**
 * Give the inner darts of a panel their vertices and sew their legs.
 *
 * @param ring Vertices of the panel's outline, inside which every dart must lie.
 * @returns The ring of vertices around each hole.
 */
export function cutInnerDarts(
  { id: panel, innerDarts = [] }: Pick<IAutoMovieGarmentPanel, "id" | "innerDarts">,
  ring: readonly number[],
  flat: IAutoMovieVector2[],
  panels: string[],
  stitches: ICutStitch[],
  lines: readonly (readonly IAutoMovieVector2[])[],
  near: number,
  spacing?: number,
): number[][] {
  const loops: IAutoMovieVector2[][] = [ring.map((i) => flat[i]!)];
  return innerDarts.map(({ id, legs }) => {
    const shares: number[] = cutLegShares(legs, lines, near, spacing);
    const [a, b] = legs.map(({ points }) => {
      const length: number = cutLength(points);
      const along: (distance: number) => IAutoMovieVector2 = prepareCutStation(points);
      return shares.map((share) => along(share * length));
    }) as [IAutoMovieVector2[], IAutoMovieVector2[]];
    const tips: [IAutoMovieVector2, IAutoMovieVector2] = [legs[0].points[0]!, legs[0].points.at(-1)!];
    const loop: IAutoMovieVector2[] = [tips[0], ...a, tips[1], ...[...b].reverse()];
    const failure: string | null = planarRingFailure(loop, `Dart ${id} of piece ${panel}`);
    if (failure) throw new RangeError(failure);
    // The same evenness that holds inside the outline fails inside another dart.
    const free: boolean = loop.every((point, i) =>
      loops.reduce((inside, other) => inside !== placeInRing(point, other) > 0, false) &&
      !cutCross(point, loop[(i + 1) % loop.length]!, loops.map((other) => [...other, other[0]!]), near).length) &&
      !loops.slice(1).some((other) => placeInRing(other[0]!, loop) > 0);
    if (!free)
      throw new RangeError(`Dart ${id} does not lie on the cloth of piece ${panel}`);
    loops.push(loop);

    const start: number = flat.length;
    for (const point of loop) {
      flat.push(point);
      panels.push(panel);
    }
    const at = (index: number): { index: number } => ({ index: start + index % loop.length });
    const count: number = shares.length + 1;
    const side = (sign: number): { index: number }[] =>
      Array.from({ length: count + 1 }, (_, i) => at((loop.length + sign * i) % loop.length));
    const own: { index: number }[] = side(1);
    stitches.push({ id: `${panel}.dart.${id}`, a: own, b: side(-1), notches: own.map((): null => null) });
    return loop.map((_, i) => start + i);
  });
}
