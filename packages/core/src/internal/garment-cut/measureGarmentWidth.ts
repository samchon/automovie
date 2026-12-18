import type {
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { pointOfSewingEdge } from "../garment-seams/pointOfSewingEdge";
import { listGarmentDistances } from "./listGarmentDistances";

/**
 * The finished width of a panel at a height of its chart, without the cloth its
 * darts take, or NaN where the panel does not reach.
 *
 * The outline goes round each dart by its tip, and its crossings with the level
 * line pair up from left to right by the even-odd rule.
 */
export function measureGarmentWidth(
  panel: IAutoMovieGarmentPanel,
  level: number,
): number {
  const loop: IAutoMovieVector2[] = panel.edges.flatMap((source) => {
    const { points } = source;
    const distances: number[] = listGarmentDistances(points);
    const fractions: number[] = distances.map((d) => d / distances.at(-1)!);
    const darts = (panel.darts ?? [])
      .filter(({ edge }) => edge === source.id)
      .sort((a, b) => a.from - b.from);
    const kept = points.slice(0, -1).flatMap((point, i) =>
      darts.some(({ from, to }) => fractions[i]! >= from && fractions[i]! <= to)
        ? []
        : [{ at: fractions[i]!, points: [point] }]);
    const folded = darts.map(({ from, to, apex }) => ({
      at: from,
      points: [
        pointOfSewingEdge({ source, fractions }, from),
        apex,
        pointOfSewingEdge({ source, fractions }, to),
      ],
    }));
    return [...kept, ...folded]
      .sort((a, b) => a.at - b.at)
      .flatMap((one) => one.points);
  });
  const crossings: number[] = loop.flatMap((a, i) => {
    const b: IAutoMovieVector2 = loop[(i + 1) % loop.length]!;
    return a.y <= level === b.y <= level
      ? []
      : [a.x + (level - a.y) / (b.y - a.y) * (b.x - a.x)];
  }).sort((a, b) => a - b);
  let width: number = 0;
  for (let i: number = 1; i < crossings.length; i += 2)
    width += crossings[i]! - crossings[i - 1]!;
  return crossings.length ? width : NaN;
}
