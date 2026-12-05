import type { IAutoMovieQuarters, IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineViewSectionRange } from "../../../geometry/AutoMovieEngineViewSectionRange";

/** Admitted common-shoulder reach, with each quarter's departure. */
export function range(
  box: IAutoMovieViewSection.IBox,
  departures: IAutoMovieQuarters<number> = [0, 0, 0, 0],
): IAutoMovieViewSection.IRange | null {
  return AutoMovieEngineViewSectionRange.create(box, departures);
}
