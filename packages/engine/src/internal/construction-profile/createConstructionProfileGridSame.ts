import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import type { CreateConstructionProfileGridPoint } from "./CreateConstructionProfileGridPoint";

/**
 * Refuse unless two readings of a queried source boundary agree.
 *
 * The tolerance is a binary64 evaluation budget, never a fit or certificate.
 */
export function createConstructionProfileGridSame(a: CreateConstructionProfileGridPoint, b: CreateConstructionProfileGridPoint, message: string): void {
  if (
    a.some(
      (v: number, k: number): boolean =>
        Math.abs(v - b[k]!) >
        32 * Number.EPSILON * Math.max(1, Math.abs(v), Math.abs(b[k]!)),
    )
  )
    AutoMovieEngineLoftAdmissionError.refuse(message);
}
