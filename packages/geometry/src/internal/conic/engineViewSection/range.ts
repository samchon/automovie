import type { IAutoMovieQuarters } from "../../../geometry/construction/IAutoMovieQuarters";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import { create } from "../engineViewSectionRange/create";

/** Admitted common-shoulder reach, with each quarter's departure. */
export function range(
  box: IAutoMovieViewSection.IBox,
  departures: IAutoMovieQuarters<number> = [0, 0, 0, 0],
): IAutoMovieViewSection.IRange | null {
  return create(box, departures);
}
