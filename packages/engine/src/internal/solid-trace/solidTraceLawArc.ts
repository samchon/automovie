import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidTraceLaw,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { AutoMovieEngineSplineCurve } from "../../geometry/AutoMovieEngineSplineCurve";
import { powBinary64 } from "../binary64/binary64Operations";

export function solidTraceLawArc(
  points: readonly AutoMovieVector3Tuple[],
): IAutoMovieSolidTraceLaw.ILaw {
  const n: number = points.length;
  const xy: number[] = AutoMovieEngineSplineCurve.interpolate(
    points.map((p: AutoMovieVector3Tuple): [number, number] => [p[0], p[1]]),
  );
  const z: number[] = AutoMovieEngineSplineCurve.interpolate(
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
    const u: number = ((((t / (2 * Math.PI)) % 1) + 1) % 1) * n;
    const i: number = Math.min(n - 1, Math.floor(u));
    const f: number = u - i;
    const g: number = 1 - f;
    const k: number = n / (2 * Math.PI);
    const w: number[][] = [
      [
        (g * g * g) / 6,
        (3 * f * f * f - 6 * f * f + 4) / 6,
        (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6,
        (f * f * f) / 6,
      ],
      [
        (-g * g) / 2,
        (3 * f * f - 4 * f) / 2,
        (-3 * f * f + 2 * f + 1) / 2,
        (f * f) / 2,
      ],
      [g, 3 * f - 2, 1 - 3 * f, f],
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
          control[(((i - 1 + j) % n) + n) % n]!;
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
      return AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, q), q1);
    },
    grad: (t: number): [AutoMovieVector3Tuple, number] => [at(t)[1], 0],
    gt: (p: AutoMovieVector3Tuple, t: number): number => {
      const [q, q1, q2] = at(t);
      return -AutoMovieEngineSolidVector.dot(q1, q1) + AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, q), q2);
    },
    extra: (
      p: AutoMovieVector3Tuple,
      dp: AutoMovieVector3Tuple,
      t: number,
    ): number => {
      const [q, q1, q2, q3] = at(t);
      return 2 * AutoMovieEngineSolidVector.dot(dp, q2) - 3 * AutoMovieEngineSolidVector.dot(q1, q2) + AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, q), q3);
    },
    angle: (): number => 0,
  };
}
