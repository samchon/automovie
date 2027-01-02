import type { AutoMovieGeometryPortHamiltonian } from "../../physics/dynamics/AutoMovieGeometryPortHamiltonian";

/** Report the first state row whose intermediate arithmetic exceeds binary64. */
export function rateOverflow(row: number): AutoMovieGeometryPortHamiltonian.IResult {
  return {
    success: false,
    value: null,
    errors: [{
      domain: "geometry",
      kind: "measurement",
      severity: "error",
      path: `rate[${row}]`,
      value: row,
      expected: "Representable intermediate values for this state rate",
      reason: "A coefficient, product or sum overflowed binary64.",
      fix: "Rescale the state and energy units together with the operators and input.",
    }],
  };
}
