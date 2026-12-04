import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import type { ILine } from "./ILine";
import { GAUSS_X } from "./GAUSS_X";
import { GAUSS_W } from "./GAUSS_W";

/*
 * The line through the landmarks. Its arc length is read by eight-point Gauss-Legendre quadrature per interval (exact for the
 * speed's polynomial approximation to far below a micrometre on a feature's scale), and inverted by bisection.
 */
export function line(through: readonly AutoMovieVector3Tuple[]): ILine {
  if (through.length < 3) throw new Error("feature template: a curved centre line needs three or more landmarks");
  const knots: number[] = [0];
  for (let i: number = 1; i < through.length; ++i) {
    const step: number = Math.hypot(
      ...AutoMovieHumanSegmentFrame.sub(through[i]!, through[i - 1]!),
    );
    if (!(step > 0)) throw new Error("feature template: two neighbouring landmarks of a centre line coincide");
    knots.push(knots[i - 1]! + step);
  }
  const splines = [0, 1, 2].map((c: number) =>
    AutoMovieEngineNaturalSpline.create(
      knots,
      through.map((p: AutoMovieVector3Tuple): number => p[c]!),
    ),
  );
  const end: number = knots.at(-1)!;
  const point = (u: number): AutoMovieVector3Tuple =>
    splines.map((s): number =>
      AutoMovieEngineNaturalSpline.evaluate(s, u),
    ) as AutoMovieVector3Tuple;
  const tangent = (u: number): AutoMovieVector3Tuple =>
    splines.map(
      (s): number => AutoMovieEngineNaturalSpline.derivative(s, u)[0],
    ) as AutoMovieVector3Tuple;
  const bend = (u: number): AutoMovieVector3Tuple =>
    splines.map(
      (s): number => AutoMovieEngineNaturalSpline.derivative(s, u)[1],
    ) as AutoMovieVector3Tuple;
  const speed = (u: number): number => Math.hypot(...tangent(u));
  function between(a: number, b: number): number {
    let sum: number = 0;
    for (let g: number = 0; g < GAUSS_X.length; ++g) sum += GAUSS_W[g]! * speed((a + b) / 2 + ((b - a) / 2) * GAUSS_X[g]!);
    return (sum * (b - a)) / 2;
  }
  function arc(u: number): number {
    let s: number = 0;
    for (let i: number = 1; i < knots.length; ++i) {
      if (u <= knots[i - 1]!) break;
      s += between(knots[i - 1]!, Math.min(u, knots[i]!));
    }
    return s;
  }
  const length: number = arc(end);
  function at(s: number): number {
    let [low, high]: number[] = [0, end];
    for (let i: number = 0; i < 80; ++i) {
      const middle: number = (low! + high!) / 2;
      if (arc(middle) < s) low = middle;
      else high = middle;
    }
    return (low! + high!) / 2;
  }
  function nearest(p: AutoMovieVector3Tuple): number {
    const samples: number = 64 * (knots.length - 1);
    let u: number = 0;
    let least: number = Infinity;
    for (let i: number = 0; i <= samples; ++i) {
      const v: number = (end * i) / samples;
      const d: number = Math.hypot(
        ...AutoMovieHumanSegmentFrame.sub(point(v), p),
      );
      if (d < least) [least, u] = [d, v];
    }
    for (let i: number = 0; i < 32; ++i) {
      const r: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
        point(u),
        p,
      );
      const t: AutoMovieVector3Tuple = tangent(u);
      const f: number = AutoMovieHumanSegmentFrame.dot(r, t);
      const df: number = AutoMovieHumanSegmentFrame.dot(t, t) + AutoMovieHumanSegmentFrame.dot(r, bend(u));
      if (!(df > 0)) break;
      const next: number = Math.min(end, Math.max(0, u - f / df));
      if (Math.abs(next - u) <= 1e-15 * end) {
        u = next;
        break;
      }
      u = next;
    }
    return u;
  }
  return { knots, end, length, point, tangent, arc, at, nearest };
}
