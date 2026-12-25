import type { IAutoMovieSweep } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IAutoMovieCompileSweepFeature } from "../../geometry/sweep/IAutoMovieCompileSweepFeature";
import type {
  IAutoMovieCompileSweepFeatureOutput,
} from "../../geometry/sweep/IAutoMovieCompileSweepFeatureOutput";
import { powBinary64 } from "../binary64/binary64Operations";
import { cubicHermiteBasis } from "../interpolation/interpolation/cubicHermiteBasis";
import { locateSpan } from "../sorted-search/locateSpan";
import { COMPILE_SWEEP_FEATURE_DENSITY } from "./COMPILE_SWEEP_FEATURE_DENSITY";
import { COMPILE_SWEEP_FEATURE_NEWTON } from "./COMPILE_SWEEP_FEATURE_NEWTON";
import type { ICompileSweepFeaturePoint } from "./ICompileSweepFeaturePoint";
import type { ISweepDomainPoint } from "./ISweepDomainPoint";
import { interpolateMonotone } from "./interpolateMonotone";

/** Prepare one displacement feature against a sweep's scale. */
export function prepareSweepFeature(
  feature: IAutoMovieSweep.IFeature,
  scale: IAutoMovieCompileSweepFeature.IScale,
  fixedGuided?: (u: number, angle: number) => number,
): IAutoMovieCompileSweepFeatureOutput {
  // unwrap the angles so consecutive points take the shorter way round, and drop repeats
  const relative: boolean = feature.type === "offset";
  const points: Array<ICompileSweepFeaturePoint> = [];
  for (const p of feature.points) {
    const last: ICompileSweepFeaturePoint | undefined =
      points[points.length - 1];
    const a: number =
      last === undefined
        ? p.angle
        : last.angle +
          (p.angle -
            last.angle -
            2 * Math.PI * Math.round((p.angle - last.angle) / (2 * Math.PI)));
    if (last !== undefined && last.at === p.at && last.angle === a) continue;
    points.push({
      at: p.at,
      angle: a,
      value: "offset" in p ? p.offset : p.radius,
    });
  }
  const n: number = points.length;
  const fixedResidual: number | undefined =
    !relative && n === 1 && fixedGuided !== undefined
      ? points[0]!.value - fixedGuided(points[0]!.at, points[0]!.angle)
      : undefined;
  const xs: Float64Array = Float64Array.from(
    points,
    (p: { at: number }): number => p.at,
  );
  const ys: Float64Array = Float64Array.from(
    points,
    (p: { angle: number }): number => p.angle,
  );
  // the point k in the domain, or a phantom point continuing the curve straight beyond its ends
  function at(array: Float64Array, k: number): number {
    return n === 1
      ? array[0]!
      : k < 0
        ? 2 * array[0]! - array[1]!
        : k >= n
          ? 2 * array[n - 1]! - array[n - 2]!
          : array[k]!;
  }
  // centripetal spacing: the square root of a chord in metres, phantom chords included
  function spacing(k: number): number {
    return Math.sqrt(
      hypotBinary64(
        (at(xs, k + 1) - at(xs, k)) * scale.length,
        (at(ys, k + 1) - at(ys, k)) * scale.radius,
      ),
    );
  }
  const knots: Float64Array = new Float64Array(n);
  for (let k: number = 1; k < n; ++k) knots[k] = knots[k - 1]! + spacing(k - 1);
  const end: number = knots[n - 1]!;
  // each segment's Hermite end derivatives per unit of its local parameter, both axes
  const tangents: Float64Array = new Float64Array(4 * Math.max(0, n - 1));
  function slope(
    array: Float64Array,
    k: number,
    before: number,
    after: number,
  ): number {
    return (
      (at(array, k) - at(array, k - 1)) / before -
      (at(array, k + 1) - at(array, k - 1)) / (before + after) +
      (at(array, k + 1) - at(array, k)) / after
    );
  }
  for (let k: number = 0; k + 1 < n; ++k) {
    const span: number = spacing(k);
    const b0: number = spacing(k - 1);
    const b1: number = spacing(k + 1);
    tangents[4 * k] = slope(xs, k, b0, span) * span;
    tangents[4 * k + 1] = slope(ys, k, b0, span) * span;
    tangents[4 * k + 2] = slope(xs, k + 1, span, b1) * span;
    tangents[4 * k + 3] = slope(ys, k + 1, span, b1) * span;
  }
  const value: (s: number) => number =
    n === 1
      ? (): number => points[0]!.value
      : interpolateMonotone({
          knots: Array.from(knots),
          values: points.map((p: { value: number }): number => p.value),
        });
  const weights: [number, number, number, number] = [0, 0, 0, 0];
  // the curve's coordinate, or its first or second derivative in the knot parameter, along one axis
  function curve(
    array: Float64Array,
    axis: number,
    s: number,
    order: 0 | 1 | 2,
  ): number {
    if (n === 1) return order === 0 ? array[0]! : 0;
    const k: number = locateSpan(knots, s);
    const width: number = knots[k + 1]! - knots[k]!;
    const t: number = (s - knots[k]!) / width;
    cubicHermiteBasis(t, order, weights);
    const mixed: number =
      weights[0] * array[k]! +
      weights[1] * tangents[4 * k + axis]! +
      weights[2] * array[k + 1]! +
      weights[3] * tangents[4 * k + 2 + axis]!;
    return order === 0 ? mixed : mixed / (order === 1 ? width : width * width);
  }
  const samples: number = COMPILE_SWEEP_FEATURE_DENSITY * (n - 1);
  const seedS: Float64Array = Float64Array.from(
    { length: samples + 1 },
    (_: unknown, j: number): number => (samples === 0 ? 0 : (end * j) / samples),
  );
  const seedU: Float64Array = Float64Array.from(seedS, (s: number): number =>
    curve(xs, 0, s, 0),
  );
  const seedA: Float64Array = Float64Array.from(seedS, (s: number): number =>
    curve(ys, 1, s, 0),
  );
  const low: number = Math.min(...seedU);
  const high: number = Math.max(...seedU);
  function wrap(a: number): number {
    return a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
  }
  function displacement(
    u: number,
    angle: number,
    local: number,
    length: number,
    guided: (u: number, angle: number) => number,
  ): number {
    // the band reaches no further along the spine than its width
    if (
      (low - u) * length >= feature.width ||
      (u - high) * length >= feature.width
    )
      return 0;
    let best: number = Infinity;
    let seed: number = 0;
    for (let j: number = 0; j <= samples; ++j) {
      const d: number = hypotBinary64(
        (u - seedU[j]!) * length,
        wrap(angle - seedA[j]!) * local,
      );
      if (d < best) {
        best = d;
        seed = j;
      }
    }
    // refine on the curve: minimize the metric distance's square over the knot parameter near the seed
    const floor: number = seedS[Math.max(0, seed - 1)]!;
    const ceiling: number = seedS[Math.min(samples, seed + 1)]!;
    let s: number = seedS[seed]!;
    for (let k: number = 0; k < COMPILE_SWEEP_FEATURE_NEWTON && n > 1; ++k) {
      const ex: number = (u - curve(xs, 0, s, 0)) * length;
      const ey: number = wrap(angle - curve(ys, 1, s, 0)) * local;
      const dx: number = curve(xs, 0, s, 1) * length;
      const dy: number = curve(ys, 1, s, 1) * local;
      const gradient: number = -(ex * dx + ey * dy);
      const hessian: number =
        dx * dx +
        dy * dy -
        (ex * curve(xs, 0, s, 2) * length + ey * curve(ys, 1, s, 2) * local);
      if (hessian <= 0) break;
      s = Math.min(ceiling, Math.max(floor, s - gradient / hessian));
    }
    // keep the seed should the refinement wander off a nearer point
    if (
      hypotBinary64(
        (u - curve(xs, 0, s, 0)) * length,
        wrap(angle - curve(ys, 1, s, 0)) * local,
      ) > best
    )
      s = seedS[seed]!;
    const on: number = curve(xs, 0, s, 0);
    const direction: number = curve(ys, 1, s, 0);
    const distance: number = hypotBinary64(
      (u - on) * length,
      wrap(angle - direction) * local,
    );
    if (distance >= feature.width) return 0;
    const x: number = distance / feature.width;
    const residual: number =
      fixedResidual ?? (relative ? value(s) : value(s) - guided(on, direction));
    return residual * powBinary64(1 - x * x, 3);
  }
  return {
    displacement,
    point: (t: number): ISweepDomainPoint => {
      const s: number = Math.min(1, Math.max(0, t)) * end;
      return { u: curve(xs, 0, s, 0), v: curve(ys, 1, s, 0) / (2 * Math.PI) };
    },
  };
}
