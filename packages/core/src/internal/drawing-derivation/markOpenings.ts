import type {
  IAutoMovieBuiltOpening,
  IAutoMovieDrawingDesignIndex,
  IAutoMovieDrawingFrame,
  IAutoMovieDrawingGap,
  IAutoMovieDrawingOpeningMark,
} from "@automovie/interface";

import { drawingOpeningMark } from "../opening-profile/drawingOpeningMark";
import { openingHasArc } from "../opening-profile/openingHasArc";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

/*
 * Select openings through any host-boundary space, derive profile/fill/absent
 * marks, and state missing geometry, substituted fill size, chorded arcs and
 * unperformed host subtraction as gaps. The element-kind filter deliberately
 * does not choose openings.
 *
 * One opening walk reuses the design index's staging/tessellation; a few linear
 * basis counts and O(O log O) id sort follow. The returned marks and
 * caller-owned gap sink survive, with no cross-view cache.
 */
export function markOpenings(
  visible: readonly IAutoMovieBuiltOpening[],
  frame: IAutoMovieDrawingFrame,
  design: IAutoMovieDrawingDesignIndex,
  gaps: IAutoMovieDrawingGap[],
): IAutoMovieDrawingOpeningMark[] {
  const openings: IAutoMovieDrawingOpeningMark[] = [];
  let arced: number = 0;
  for (const opening of visible) {
    const mark: IAutoMovieDrawingOpeningMark = drawingOpeningMark(
      design,
      frame,
      opening,
    );
    openings.push(mark);
    if (mark.basis === "profile" && openingHasArc(opening.profile!)) ++arced;
  }
  function count(basis: IAutoMovieDrawingOpeningMark["basis"]): number {
    return openings.filter(
      (mark: IAutoMovieDrawingOpeningMark): boolean => mark.basis === basis,
    ).length;
  }
  const unproven: number = count("none");
  const substituted: number = count("fill");
  if (unproven !== 0)
    gaps.push({
      subject: "opening-geometry",
      status: "not-run",
      reason: `${unproven} drawn opening(s) carry neither a void of their own on a boundary face nor a filling element with geometry, so nothing in the design says where or how large they are`,
      remedy:
        "give the opening a profile on a boundary that carries a face, or a filling element with geometry",
    });
  if (substituted !== 0)
    gaps.push({
      subject: "opening-profile",
      status: "not-run",
      reason: `${substituted} drawn opening(s) have no void of their own, so their size is the filling element's extent, which is the leaf and not the hole`,
      remedy:
        "author the opening's profile on its host boundary's face, then re-derive",
    });
  if (arced !== 0)
    gaps.push({
      subject: "curved-linework",
      status: "unsupported",
      reason: `${arced} drawn opening(s) have arc edges, which are drafted as chords at a fixed density rather than as true curve segments`,
      remedy:
        "read the chorded outline as linework; the scheduled width and height are the bounding hull the wall kernel cuts, which is tight for an arc on a chord parallel to a face axis",
    });
  if (count("profile") !== 0)
    gaps.push({
      subject: "opening-void-subtraction",
      status: "unsupported",
      reason:
        "an opening's void is drafted as its own outline over its host's linework rather than subtracted from it, so the host reads as unbroken behind the opening",
      remedy:
        "read the opening outline as the void; subtract it from the host once boolean linework exists",
    });
  return openings.sort(
    (
      left: IAutoMovieDrawingOpeningMark,
      right: IAutoMovieDrawingOpeningMark,
    ): number => compareCodeUnits(left.opening, right.opening),
  );
}
