import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IHumanFrame } from "../human-performance-reading/IHumanFrame";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanPlacementBasis } from "./IHumanPlacementBasis";

/** The innermost fit owns this person's independent carrier through its last pose. */
export function readHumanPlacementBasis(
  self: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  time: number,
): IHumanFrame | undefined {
  let basis: IHumanPlacementBasis | undefined = self.basis;
  while (basis !== undefined && basis.person !== person) basis = basis.previous;
  if (basis === undefined || time <= basis.start) return undefined;
  basis.borrowed = true;
  return basis.read(Math.min(time, basis.end));
}
