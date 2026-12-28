import type {
  IAutoMovieParameterizeSweepSection,
  IAutoMovieSweepSection,
} from "@automovie/interface";

import { powBinary64, writeSineCosine } from "../binary64/binary64Operations";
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
      point: (t: number): IAutoMovieSweepSection.IPoint => prepared.point(t),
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
      if (h <= 0) throw new Error("superellipse half-axes must be positive");
    });
    const powers: number[] = [
      section.exponents.upperRight,
      section.exponents.upperLeft,
      section.exponents.lowerLeft,
      section.exponents.lowerRight,
    ].map((n: number): number => {
      if (n < 1 || n > 20)
        throw new Error("superellipse exponents must lie in [1, 20]");
      return 2 / n;
    });
    const cx: number = section.centre?.x ?? 0;
    const cy: number = section.centre?.y ?? 0;
    const trig: Float64Array = new Float64Array(2);
    return {
      segments: 4,
      point: (t: number): IAutoMovieSweepSection.IPoint => {
        const p: number = 2 * Math.PI * (t - Math.floor(t));
        const q: number = Math.min(3, Math.floor(p / (Math.PI / 2)));
        const power: number = powers[q]!;
        writeSineCosine(p, trig, 0);
        const s: number = trig[0]!;
        const c: number = trig[1]!;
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
        const p0: IAutoMovieSweepSection.IPoint = at(i - 1);
        const p1: IAutoMovieSweepSection.IPoint = at(i);
        const p2: IAutoMovieSweepSection.IPoint = at(i + 1);
        const p3: IAutoMovieSweepSection.IPoint = at(i + 2);
        const w0: number = w[0]!;
        const w1: number = w[1]!;
        const w2: number = w[2]!;
        const w3: number = w[3]!;
        return {
          x: w0 * p0.x + w1 * p1.x + w2 * p2.x + w3 * p3.x,
          y: w0 * p0.y + w1 * p1.y + w2 * p2.y + w3 * p3.y,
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
      const w0: number = r * r * r;
      const w1: number = 3 * r * r * s;
      const w2: number = 3 * r * s * s;
      const w3: number = s * s * s;
      const p0: IAutoMovieSweepSection.IPoint = at(3 * i);
      const p1: IAutoMovieSweepSection.IPoint = at(3 * i + 1);
      const p2: IAutoMovieSweepSection.IPoint = at(3 * i + 2);
      const p3: IAutoMovieSweepSection.IPoint = at(3 * i + 3);
      return {
        x: w0 * p0.x + w1 * p1.x + w2 * p2.x + w3 * p3.x,
        y: w0 * p0.y + w1 * p1.y + w2 * p2.y + w3 * p3.y,
      };
    },
  };
}
