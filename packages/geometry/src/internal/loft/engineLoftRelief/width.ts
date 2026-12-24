
import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";

/** Phase width of a relief window; an empty interval spans the full turn. */
export function width(relief: IAutoMovieLoftRelief): number {
  const w: number = positiveModulo(
    relief.phases.end - relief.phases.start,
    2 * Math.PI,
  );
  return w === 0 ? 2 * Math.PI : w;
}
