/**
 * The hyperbolic anomaly by `M_to_F`: Newton's method on `e sinh F − F − M`
 * from `asinh(M / e)`, stopping under poliastro's step of 1.48e-8 or after its
 * 100 steps.
 */
export function prepareHyperbolic(ecc: number): (mean: number) => number {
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
