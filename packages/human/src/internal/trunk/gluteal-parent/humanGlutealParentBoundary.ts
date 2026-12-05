import type { IAutoMovieHumanGlutealParent } from "@automovie/interface";

import type { HumanGlutealParentField } from "./HumanGlutealParentField";

/**
 * A source-owned endpoint; no scalar jet is invented by the contact solve.
 */
export function humanGlutealParentBoundary(
  field: HumanGlutealParentField,
  x: number,
  station: number,
  phase: number,
): IAutoMovieHumanGlutealParent.IBoundary {
  return { x, owner: field.part.name, station, phase };
}
