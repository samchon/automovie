import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { AutoMovieGeometryPortHamiltonian } from "../../physics/dynamics/AutoMovieGeometryPortHamiltonian";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { rateOverflow } from "./rateOverflow";

/** Apply the canonical skew pair and one diagonal loss without building matrices. */
export function canonicalRate(
  gradient: Readonly<AutoMovieVector2Tuple>,
  damping: number,
  force: number,
): AutoMovieGeometryPortHamiltonian.IResult {
  if (damping < 0)
    return {
      success: false,
      value: null,
      errors: [{
        domain: "geometry",
        kind: "measurement",
        severity: "error",
        path: "damping",
        value: damping,
        expected: "Nonnegative damping",
        reason: "Negative damping supplies energy.",
        fix: "Supply active forcing through the force input.",
      }],
    };
  const [slope, speed] = gradient;
  const change: number = -slope - damping * speed + force;
  // With finite slope and force, any overflow persists through the last addition.
  if (overflowsBinary64(change)) return rateOverflow(1);
  return { success: true, value: Float64Array.of(speed, change) };
}
