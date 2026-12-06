import type { IAutoMovieBuiltEnvironment, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingFrame, IAutoMovieDrawingGap, IAutoMovieDrawingRegion, IAutoMovieSectionDrawingSpaces } from "@automovie/interface";

import { sectionDrawingSpaces } from "../drawing-cells/sectionDrawingSpaces";

/*
 * Delegate cell sectioning and translate its faceted ids, omitted shells and
 * unbounded-cell counts into caller-owned gaps, returning the actual regions
 * unchanged. The validated design/frame and optional inclusion set are shared
 * with drafting; no shell section or curved correction is invented here.
 *
 * Cost follows the full section owner, including per-cell plane clipping and
 * region sorting; gap additions are constant except formatting faceted ids, and
 * no section data survives except the returned regions/gaps.
 */
export function sectionRegions(
  environment: IAutoMovieBuiltEnvironment,
  frame: IAutoMovieDrawingFrame,
  design: IAutoMovieDrawingDesignIndex,
  spaces: ReadonlySet<string> | null,
  gaps: IAutoMovieDrawingGap[],
): IAutoMovieDrawingRegion[] {
  const section: IAutoMovieSectionDrawingSpaces.IResult = sectionDrawingSpaces(
    {
      environment,
      frame,
      design,
      spaces,
    },
  );
  if (section.faceted.length !== 0)
    gaps.push({
      // The same subject and word the quantity report uses, so a sheet and a
      // take-off agree about whether a dome was drawn or approximated.
      subject: "curved-space-boundary",
      status: "unsupported",
      reason: `${section.faceted.length} sectioned space(s) (${section.faceted.join(", ")}) declare their stated volume faceted, so the outline drawn for them is the flats they were written as and not the curved region those flats stand for`,
      remedy:
        "read the faceted outline as chords of the region it stands for; a true section needs a curved boundary primitive this record does not carry",
    });
  if (section.shelled !== 0)
    gaps.push({
      // `unsupported`: the shell is exactly the region, and what is missing is
      // plane-versus-shell sectioning, which this drafter does not perform.
      subject: "shelled-space-section",
      status: "unsupported",
      reason: `${section.shelled} logical space(s) state their volume as a closed boundary shell, which this drafter cannot section: only half-space cells are cut, so those spaces contribute no region to the sheet`,
      remedy:
        "state the space as convex cells to have it sectioned, or read its extent from the shell itself until plane-versus-shell sectioning exists",
    });
  if (section.unbounded !== 0)
    gaps.push({
      // `not-run`, as in the quantity report: sectioning exists, and what is
      // missing is a cell closed enough to run it on.
      subject: "unbounded-space-cell",
      status: "not-run",
      reason: `${section.unbounded} logical cell(s) are not bounded by their own half-spaces, so their cross-section has no finite outline`,
      remedy:
        "close each cell with enough half-spaces to bound it, or split the region into bounded cells",
    });
  return section.regions;
}
