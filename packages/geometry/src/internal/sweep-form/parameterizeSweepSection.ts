import type {
  IAutoMovieParameterizeSweepSection,
  IAutoMovieSweepSection,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { powBinary64 } from "../binary64/binary64Operations";
import { outlinePoints } from "../model-form/outlinePoints";
import { periodicBSplineWeights } from "../periodic-bspline/periodicBSplineWeights";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { prepareSketchSection } from "./prepareSketchSection";

/** Parameterize a retained section curve on the wrapped interval `[0, 1)` . */
export function parameterizeSweepSection(
  section: IAutoMovieSweepSection,
): IAutoMovieParameterizeSweepSection.IResult {
  if (section.type === "sketch") {
    const prepared = prepareSketchSection(section);
    return {
      segments: prepared.segments,
      point: (t: number): IAutoMovieSweepSection.IPoint => {
        const sample = prepared.sample(t);
        return { x: sample.x, y: sample.y };
      },
    };
  }
  if (section.type === "superellipse") {
    const half: number[] = [
      section.right,
      section.up,
      section.left,
      section.down,
    ];
    half.forEach((h: number): void => {
      if (!Number.isFinite(h) || h <= 0)
        throw new Error("superellipse half-axes must be positive");
    });
    const powers: number[] = [
      section.exponents.upperRight,
      section.exponents.upperLeft,
      section.exponents.lowerLeft,
      section.exponents.lowerRight,
    ].map((n: number): number => {
      if (!Number.isFinite(n) || n < 1 || n > 20)
        throw new Error("superellipse exponents must lie in [1, 20]");
      return 2 / n;
    });
    const cx: number = section.centre?.x ?? 0;
    const cy: number = section.centre?.y ?? 0;
    return {
      segments: 4,
      point: (t: number): IAutoMovieSweepSection.IPoint => {
        const p: number = 2 * Math.PI * (t - Math.floor(t));
        const q: number = Math.min(3, Math.floor(p / (Math.PI / 2)));
        const power: number = powers[q]!;
        const c: number = cosBinary64(p);
        const s: number = sinBinary64(p);
        const a: number = c >= 0 ? section.right : section.left;
        const b: number = s >= 0 ? section.up : section.down;
        return {
          x: cx + a * Math.sign(c) * powBinary64(Math.abs(c), power),
          y: cy + b * Math.sign(s) * powBinary64(Math.abs(s), power),
        };
      },
    };
  }
  const points: IAutoMovieSweepSection.IPoint[] =
    section.type === "polygon" ? outlinePoints(section.points) : section.points;
  const m: number = points.length;
  function at(k: number): IAutoMovieSweepSection.IPoint {
    return points[positiveModulo(k, m)]!;
  }
  if (section.type === "polygon") {
    if (m < 3) throw new Error("polygon section needs at least three points");
    return {
      segments: m,
      point: (t: number): IAutoMovieSweepSection.IPoint => {
        const x: number = (t - Math.floor(t)) * m;
        const i: number = Math.min(m - 1, Math.floor(x));
        const s: number = x - i;
        const a: IAutoMovieSweepSection.IPoint = at(i);
        const b: IAutoMovieSweepSection.IPoint = at(i + 1);
        return s === 0
          ? { x: a.x, y: a.y }
          : { x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s };
      },
    };
  }
  if (section.type === "bspline") {
    if (m < 3)
      throw new Error("B-spline section needs at least three control points");
    return {
      segments: m,
      point: (t: number): IAutoMovieSweepSection.IPoint => {
        const x: number = (t - Math.floor(t)) * m;
        const i: number = Math.min(m - 1, Math.floor(x));
        const w: number[] = periodicBSplineWeights(x - i);
        const p: IAutoMovieSweepSection.IPoint[] = [
          at(i - 1),
          at(i),
          at(i + 1),
          at(i + 2),
        ];
        return {
          x: w.reduce(
            (sum: number, wk: number, k: number): number => sum + wk * p[k]!.x,
            0,
          ),
          y: w.reduce(
            (sum: number, wk: number, k: number): number => sum + wk * p[k]!.y,
            0,
          ),
        };
      },
    };
  }
  if (m < 3 || m % 3 !== 0)
    throw new Error("Bezier section needs a positive multiple of three points");
  const segments: number = m / 3;
  return {
    segments,
    point: (t: number): IAutoMovieSweepSection.IPoint => {
      const x: number = (t - Math.floor(t)) * segments;
      const i: number = Math.min(segments - 1, Math.floor(x));
      const s: number = x - i;
      const r: number = 1 - s;
      const w: number[] = [r * r * r, 3 * r * r * s, 3 * r * s * s, s * s * s];
      const p: IAutoMovieSweepSection.IPoint[] = [
        at(3 * i),
        at(3 * i + 1),
        at(3 * i + 2),
        at(3 * i + 3),
      ];
      return {
        x: w.reduce(
          (sum: number, wk: number, k: number): number => sum + wk * p[k]!.x,
          0,
        ),
        y: w.reduce(
          (sum: number, wk: number, k: number): number => sum + wk * p[k]!.y,
          0,
        ),
      };
    },
  };
}
