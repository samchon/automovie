import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySplineCurve } from "../../geometry/curve/AutoMovieGeometrySplineCurve";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidTraceLaw } from "../../geometry/solid/IAutoMovieSolidTraceLaw";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
import * as AutoMovieGeometryPeriodicBsplineOperations from "../../operations/AutoMovieGeometryPeriodicBsplineOperations";
import { constructionPhase } from "../scalar-arithmetic/scalarArithmetic/constructionPhase";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const periodicBSplineWeights = AutoMovieGeometryPeriodicBsplineOperations.periodicBSplineWeights;
const positiveModulo = AutoMovieGeometryMath.positiveModulo;

export function solidTraceLawArc(
  points: readonly AutoMovieVector3Tuple[],
): IAutoMovieSolidTraceLaw.ILaw {
  const n: number = points.length;
  const xy: number[] = AutoMovieGeometrySplineCurve.interpolate(
    points.map((p: AutoMovieVector3Tuple): [number, number] => [p[0], p[1]]),
  );
  const z: number[] = AutoMovieGeometrySplineCurve.interpolate(
    points.map((p: AutoMovieVector3Tuple): [number, number] => [p[2], 0]),
  );
  const control: AutoMovieVector3Tuple[] = Array.from(
    { length: n },
    (_: unknown, k: number): AutoMovieVector3Tuple => [
      xy[k]!,
      xy[n + k]!,
      z[k]!,
    ],
  );
  function at(
    t: number,
  ): [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ] {
    const u: number = constructionPhase(t / (2 * Math.PI), 1) * n;
    const i: number = Math.min(n - 1, Math.floor(u));
    const f: number = u - i;
    const k: number = n / (2 * Math.PI);
    const w: number[][] = [
      periodicBSplineWeights(f),
      periodicBSplineWeights(f, 1),
      periodicBSplineWeights(f, 2),
      [-1, 3, -3, 1],
    ];
    const out: [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ] = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    for (let d: number = 0; d < 4; d++)
      for (let j: number = 0; j < 4; j++) {
        const c: AutoMovieVector3Tuple =
          control[positiveModulo(i - 1 + j, n)]!;
        const s: number = w[d]![j]! * powBinary64(k, d);
        out[d]![0] += s * c[0];
        out[d]![1] += s * c[1];
        out[d]![2] += s * c[2];
      }
    return out;
  }
  return {
    g: (p: AutoMovieVector3Tuple, _phi: number, t: number): number => {
      const [q, q1] = at(t);
      return AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, q), q1);
    },
    grad: (t: number): [AutoMovieVector3Tuple, number] => [at(t)[1], 0],
    gt: (p: AutoMovieVector3Tuple, t: number): number => {
      const [q, q1, q2] = at(t);
      return -AutoMovieGeometrySolidVector.dot(q1, q1) + AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, q), q2);
    },
    extra: (
      p: AutoMovieVector3Tuple,
      dp: AutoMovieVector3Tuple,
      t: number,
    ): number => {
      const [q, q1, q2, q3] = at(t);
      return 2 * AutoMovieGeometrySolidVector.dot(dp, q2) - 3 * AutoMovieGeometrySolidVector.dot(q1, q2) + AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, q), q3);
    },
    angle: (): number => 0,
  };
}
