import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveStretch } from "../least-work/ICurveStretch";
import { attitudeVariation } from "../least-work/attitudeVariation";
import { curveStretch } from "../least-work/curveStretch";
import { curveVariation } from "../least-work/curveVariation";
import type { ICurveTrack } from "./ICurveTrack";
import { componentWay } from "./componentWay";
import { createTravelSearch } from "./createTravelSearch";
import { unrollCurve } from "./unrollCurve";

/**
 * Cut a curve at its knots inside an interval, sum the way of each component from knot
 * to knot, and precompute per-stretch variation and rate-area bounds once.
 * An interval of no length has one knot and no stretch.
 */
export function trackCurve(
  written: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
  grids?: Map<string, Pick<ICurveTrack, "knots" | "span">>,
): ICurveTrack {
  const curve: IAutoMovieStagedCurve = unrollCurve(written, { start, end });
  const { width } = curve;
  const inside: number[] = [start];
  if (start < end) {
    for (const second of curve.times)
      if (second > inside[inside.length - 1]! && second < end)
        inside.push(second);
    inside.push(end);
  }
  const key: string = grids && inside.length > 2 ? inside.join(",") : "";
  let grid = grids?.get(key);
  if (!grid) {
    grid = {
      knots: Float64Array.from(inside),
      span: { from: NaN, to: NaN, first: 0, last: 0 },
    };
    if (grids) {
      const first = grids.values().next().value;
      if (first) {
        const search = first.span.search ?? createTravelSearch();
        first.span.search = search;
        grid.span.search = search;
      }
      grids.set(key, grid);
    }
  }
  const { knots, span } = grid;
  const count: number = Math.max(0, knots.length - 1);
  const stretches: ICurveStretch[] = [];
  const ways = Array.from({ length: width }, () => new Float64Array(count));
  const moved: Int32Array = new Int32Array(width * knots.length);
  const maxVal: Float64Array = new Float64Array(count);
  const maxRate1: Float64Array = new Float64Array(count);
  const maxRate2: Float64Array = new Float64Array(count);
  const area: Float64Array = new Float64Array(count);
  const isAttitude: boolean = width === 4;
  const attRate1: Float64Array | null = isAttitude
    ? new Float64Array(count)
    : null;
  const attRate2: Float64Array | null = isAttitude
    ? new Float64Array(count)
    : null;

  for (let knot: number = 1; knot < knots.length; ++knot) {
    const i: number = knot - 1;
    const stretch: ICurveStretch | null = curveStretch(curve, {
      start: knots[i]!,
      end: knots[knot]!,
    });
    if (!stretch)
      throw new Error(`A curve has a knot between ${knots[i]} and ${knots[knot]} s that its times do not name.`);
    stretches.push(stretch);
    for (let at: number = width * knot; at < width * (knot + 1); ++at) {
      const way: number = componentWay(
        stretch.coefficients,
        4 * (at % width),
        0,
        stretch.seconds,
      );
      ways[at % width]![i] = way;
      moved[at] = moved[at - width]! + (way === 0 ? 0 : 1);
    }
    const row: Float64Array = curveVariation(stretch);
    const val: number = row[0]!;
    const r1: number = row[1]!;
    const r2: number = row[2]!;
    maxVal[i] = val;
    maxRate1[i] = r1;
    maxRate2[i] = r2;
    if (isAttitude) {
      const turn: number = attitudeVariation(stretch)[1]!;
      attRate1![i] = turn;
      attRate2![i] = turn === Infinity
        ? Infinity
        : (r1 > 0 ? (turn * r2) / r1 : (2 * r2) / val) + (turn * turn) / 2;
    }
    area[i] = stretch.seconds * (attRate1?.[i] ?? r1);
  }
  return {
    width,
    knots,
    span,
    stretches,
    ways,
    moved,
    maxVal,
    maxRate1,
    maxRate2,
    area,
    ranges: new Map(),
    attRate1,
    attRate2,
  };
}
