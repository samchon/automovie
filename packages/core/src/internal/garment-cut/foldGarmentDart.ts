import type {
  IAutoMovieGarmentDart,
  IAutoMovieVector2,
} from "@automovie/interface";

import { pointOfSewingEdge } from "../garment-seams/pointOfSewingEdge";
import { listGarmentDistances } from "./listGarmentDistances";

/**
 * Open a dart of equal legs on a run, or return `null` when its mouth leaves
 * the run or takes no cloth.
 *
 * FreeSewing 8a8de5a271 (MIT), `designs/penelope/src/utils.mjs`,
 * `addDartToCurve`: the legs stand half the intake along the curve from the
 * middle, and the tip lies at the depth from the middle, square to the line
 * between them. GarmentCode d449629979 (MIT),
 * `pygarment/garmentcode/edge_factory.py`, `dart_shape`, keeps both legs
 * equal, so the tip stands over the middle of that line.
 *
 * @param dart Arc lengths along the run and the depth, in metres.
 */
export function foldGarmentDart(
  edge: string,
  points: readonly IAutoMovieVector2[],
  dart: { at: number; from: "start" | "end"; intake: number; depth: number },
): IAutoMovieGarmentDart | null {
  const distances: number[] = listGarmentDistances(points);
  const length: number = distances.at(-1)!;
  const at: number = dart.from === "start" ? dart.at : length - dart.at;
  // An end of the mouth within the roundoff of the run's length, as
  // `snapSewingStation` bounds it, stands on the run's end.
  const slack: number = 4 * points.length * Number.EPSILON;
  const snap = (fraction: number, end: number): number =>
    Math.abs(fraction - end) <= slack ? end : fraction;
  const from: number = snap((at - dart.intake / 2) / length, 0);
  const to: number = snap((at + dart.intake / 2) / length, 1);
  if (!(dart.intake > 0 && dart.depth > 0 && dart.depth < Infinity && from >= 0 && to <= 1))
    return null;
  const run = {
    source: { id: edge, points, allowance: 0 },
    fractions: distances.map((d) => d / length),
  };
  const a: IAutoMovieVector2 = pointOfSewingEdge(run, from);
  const b: IAutoMovieVector2 = pointOfSewingEdge(run, to);
  const middle: IAutoMovieVector2 = pointOfSewingEdge(run, at / length);
  const width: number = Math.hypot(b.x - a.x, b.y - a.y);
  // The cloth lies to the left of the run.
  const inward: IAutoMovieVector2 = { x: (a.y - b.y) / width, y: (b.x - a.x) / width };
  const centre: IAutoMovieVector2 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const rise: number = dart.depth +
    (middle.x - centre.x) * inward.x + (middle.y - centre.y) * inward.y;
  return {
    edge,
    from,
    to,
    apex: { x: centre.x + rise * inward.x, y: centre.y + rise * inward.y },
  };
}
