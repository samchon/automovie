import type { IAutoMovieHumanGlutealParent } from "@automovie/interface";

import type { Field } from "./Field";

/*
 * A source-owned endpoint; no scalar jet is invented by the contact solve.
 */
export function boundary(
  field: Field,
  x: number,
  station: number,
  phase: number,
): IAutoMovieHumanGlutealParent.IBoundary {
  return { x, owner: field.part.name, station, phase };
}
