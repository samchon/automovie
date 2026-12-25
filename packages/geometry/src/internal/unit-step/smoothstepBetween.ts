import { clampUnitInterval } from "../scalar-arithmetic/scalarArithmetic/clampUnitInterval";
import { smoothstep } from "./smoothstep";

/**
 * The cubic step from 0 at `from` to 1 at `to`, held at both ends, as the
 * `smoothstep` of a shader. With `from` above `to` it falls instead of rising.
 *
 * @param from Where the step starts.
 * @param to Where the step ends, other than `from`.
 * @param value The place to read.
 */
export function smoothstepBetween(
  from: number,
  to: number,
  value: number,
): number {
  return smoothstep(clampUnitInterval((value - from) / (to - from)));
}
