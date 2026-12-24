import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

const { powBinary64 } = AutoMovieGeometryBinary64Operations;

/**
 * The eccentric anomaly of an ellipse by Markley's equations (5), (9), (10),
 * (14), (15), (20), (22) and (26), in `markley_coe`'s order, with the mean
 * anomaly first brought into [−π, π).
 */
export function prepareMarkley(ecc: number): (mean: number) => number {
  const turn: number = 2 * Math.PI;
  const base: number = 3 * Math.PI ** 2;
  const factor: number = 1.6 * Math.PI;
  const plus: number = 1 + ecc;
  const minus: number = 1 - ecc;
  const least: number = 3 * (1 - ecc);
  const divisor: number = Math.PI ** 2 - 6;
  return (mean: number): number => {
    const m: number =
      AutoMovieGeometryMath.positiveModulo(mean + Math.PI, turn) - Math.PI;
    // Equation (20) as the paper prints it, with its factor π: the starter
    // then leaves a residual at the double's precision at every eccentricity.
    const alpha: number =
      (base + (factor * (Math.PI - Math.abs(m))) / plus) / divisor;
    const d: number = least + alpha * ecc;
    const q: number = 2 * alpha * d * minus - m ** 2;
    const r: number = 3 * alpha * d * (d - 1 + ecc) * m + powBinary64(m, 3);
    const w: number = powBinary64(
      Math.abs(r) + Math.sqrt(powBinary64(q, 3) + r ** 2),
      2 / 3,
    );
    const e: number = ((2 * r * w) / (w ** 2 + w * q + q ** 2) + m) / d;
    const f2: number = ecc * Math.sin(e);
    const f3: number = ecc * Math.cos(e);
    const f0: number = e - f2 - m;
    const f1: number = 1 - f3;
    const f4: number = -f2;
    const delta3: number = -f0 / (f1 - (0.5 * f0 * f2) / f1);
    const delta4: number =
      -f0 / (f1 + 0.5 * delta3 * f2 + (1 / 6) * delta3 ** 2 * f3);
    const delta5: number =
      -f0 /
      (f1 +
        0.5 * delta4 * f2 +
        (1 / 6) * delta4 ** 2 * f3 +
        (1 / 24) * powBinary64(delta4, 3) * f4);
    return e + delta5;
  };
}
