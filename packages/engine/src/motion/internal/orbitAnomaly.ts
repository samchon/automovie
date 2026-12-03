import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/*
 * Kepler's equation between the true and the mean anomaly of an ellipse or a
 * hyperbola, radians.
 *
 * Ported from poliastro 21fd771 (MIT): `src/poliastro/core/angles.py`
 * (`nu_to_E`, `E_to_nu`, `nu_to_F`, `F_to_nu`, `E_to_M`, `F_to_M`, `M_to_F`)
 * and `src/poliastro/core/propagation/markley.py` (`markley_coe`). The ellipse
 * is inverted by Markley 1995, "Kepler equation solver", Celest. Mech. Dyn.
 * Astr. 63:101: a cubic starter and one fifth-order correction, a fixed count
 * of operations accurate to the double's precision at every eccentricity
 * under 1. poliastro has no such form for the hyperbola, so `M_to_F` runs
 * Newton's method from `asinh(M / e)` to its tolerance, which converges at
 * every mean anomaly because `e sinh F − F` is convex on each side of 0.
 */
export namespace orbitAnomaly {
  /*
   * The mean anomaly at a true anomaly: `E − e sin E` on an ellipse and
   * `e sinh F − F` on a hyperbola. On a hyperbola the true anomaly lies
   * strictly within the asymptotes, |ν| < acos(−1/e).
   */
  export function prepareMean(ecc: number): (nu: number) => number {
    if (ecc < 1) {
      const root: number = Math.sqrt((1 - ecc) / (1 + ecc));
      return (nu: number): number => {
        const e: number = 2 * Math.atan(root * Math.tan(nu / 2));
        return e - ecc * Math.sin(e);
      };
    }
    const root: number = Math.sqrt((ecc - 1) / (ecc + 1));
    return (nu: number): number => {
      const f: number = 2 * Math.atanh(root * Math.tan(nu / 2));
      return ecc * Math.sinh(f) - f;
    };
  }

  /*
   * The true anomaly at a mean anomaly, in (−π, π].
   */
  export function prepareTrueAnomaly(ecc: number): (m: number) => number {
    if (ecc < 1) {
      const markley: (m: number) => number = prepareMarkley(ecc);
      const turned: (e: number) => number = prepareTrueAnomalyOfEccentric(ecc);
      return (m: number): number => turned(markley(m));
    }
    const hyperbolic: (m: number) => number = prepareHyperbolic(ecc);
    const turned: (f: number) => number = prepareTrueAnomalyOfHyperbolic(ecc);
    return (m: number): number => turned(hyperbolic(m));
  }

  /*
   * The true anomaly of an ellipse's eccentric anomaly, `E_to_nu`.
   */
  export function prepareTrueAnomalyOfEccentric(
    ecc: number,
  ): (e: number) => number {
    const root: number = Math.sqrt((1 + ecc) / (1 - ecc));
    return (e: number): number => 2 * Math.atan(root * Math.tan(e / 2));
  }

  /*
   * The true anomaly of a hyperbola's hyperbolic anomaly, `F_to_nu`.
   */
  export function prepareTrueAnomalyOfHyperbolic(
    ecc: number,
  ): (f: number) => number {
    const root: number = Math.sqrt((ecc + 1) / (ecc - 1));
    return (f: number): number => 2 * Math.atan(root * Math.tanh(f / 2));
  }
}

/*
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

/*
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
