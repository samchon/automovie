import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { prepareTrueAnomalyOfEccentric } from "./prepareTrueAnomalyOfEccentric";
import { prepareTrueAnomalyOfHyperbolic } from "./prepareTrueAnomalyOfHyperbolic";

/**
 * Invert mean anomaly on an ellipse or hyperbola.
 *
 * The ellipse uses Markley (1995), as in poliastro 21fd771 (MIT). The
 * hyperbola uses that version's M_to_F Newton iteration.
 */

export function prepareTrueOrbitalAnomaly(ecc: number): (m: number) => number {
  if (ecc < 1) {
    const markley: (m: number) => number = prepareMarkley(ecc);
    const turned: (e: number) => number = prepareTrueAnomalyOfEccentric(ecc);
    return (m: number): number => turned(markley(m));
  }
  const hyperbolic: (m: number) => number = prepareHyperbolic(ecc);
  const turned: (f: number) => number = prepareTrueAnomalyOfHyperbolic(ecc);
  return (m: number): number => turned(hyperbolic(m));
}

/**
 * The eccentric anomaly of an ellipse by Markley's equations (5), (9), (10),
 * (14), (15), (20), (22) and (26), in `markley_coe`'s order, with the mean
 * anomaly first brought into [−π, π).
 */
function prepareMarkley(ecc: number): (mean: number) => number {
  const turn: number = 2 * Math.PI;
  const base: number = 3 * Math.PI ** 2;
  const factor: number = 1.6 * Math.PI;
  const plus: number = 1 + ecc;
  const minus: number = 1 - ecc;
  const least: number = 3 * (1 - ecc);
  const divisor: number = Math.PI ** 2 - 6;
  return (mean: number): number => {
    const m: number =
      AutoMovieEngineMath.positiveModulo(mean + Math.PI, turn) - Math.PI;
    // Equation (20) as the paper prints it, with its factor π: the starter
    // then leaves a residual at the double's precision at every eccentricity.
    const alpha: number =
      (base + (factor * (Math.PI - Math.abs(m))) / plus) / divisor;
    const d: number = least + alpha * ecc;
    const q: number = 2 * alpha * d * minus - m ** 2;
    const r: number = 3 * alpha * d * (d - 1 + ecc) * m + m ** 3;
    const w: number = (Math.abs(r) + Math.sqrt(q ** 3 + r ** 2)) ** (2 / 3);
    const e: number = ((2 * r * w) / (w ** 2 + w * q + q ** 2) + m) / d;
    const f0: number = e - ecc * Math.sin(e) - m;
    const f1: number = 1 - ecc * Math.cos(e);
    const f2: number = ecc * Math.sin(e);
    const f3: number = ecc * Math.cos(e);
    const f4: number = -f2;
    const delta3: number = -f0 / (f1 - (0.5 * f0 * f2) / f1);
    const delta4: number =
      -f0 / (f1 + 0.5 * delta3 * f2 + (1 / 6) * delta3 ** 2 * f3);
    const delta5: number =
      -f0 /
      (f1 +
        0.5 * delta4 * f2 +
        (1 / 6) * delta4 ** 2 * f3 +
        (1 / 24) * delta4 ** 3 * f4);
    return e + delta5;
  };
}

/**
 * The hyperbolic anomaly by `M_to_F`: Newton's method on `e sinh F − F − M`
 * from `asinh(M / e)`, stopping under poliastro's step of 1.48e-8 or after its
 * 100 steps.
 */
function prepareHyperbolic(ecc: number): (mean: number) => number {
  return (mean: number): number => {
    let f: number = Math.asinh(mean / ecc);
    for (let step: number = 0; step < 100; ++step) {
      const delta: number =
        (ecc * Math.sinh(f) - f - mean) / (ecc * Math.cosh(f) - 1);
      f -= delta;
      if (Math.abs(delta) < 1.48e-8) break;
    }
    return f;
  };
}
