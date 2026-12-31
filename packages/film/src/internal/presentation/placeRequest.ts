import type { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";
import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import type { IPresentationGrid } from "./IPresentationGrid";
import { gridSecond } from "./gridSecond";
import { gridTimestamp } from "./gridTimestamp";
import { identifyCut } from "./identifyCut";
import { readPresentationGrid } from "./readPresentationGrid";

/** Resolve a second or an interval to the decoded frames that it touches and to their cut. */
export function placeRequest(
  { audit, sha256, cut, requested }: AutoMovieFilmPresentation.IPlaceProps,
): IFilmResult<AutoMovieFilmPresentation.IPlacement> {
  const grid: IPresentationGrid | null = readPresentationGrid(audit, sha256);
  if (grid === null)
    return {
      success: true,
      value: {
        observed: null,
        second: requested.from,
        cut: identifyCut(cut, null, null),
      },
    };
  const { from, to }: AutoMovieFilmPresentation.IRequested = requested;
  const end: number = gridSecond(grid, grid.frameCount);
  if (to !== null && to <= from)
    return refuse(
      "film.presentation",
      "presentation",
      ["requested"],
      requested,
      "An interval that ends after it starts",
      `Review interval ends at ${to} s, not after its start at ${from} s`,
      "Choose an end after the start.",
    );
  if (
    !Number.isFinite(from) ||
    from < 0 ||
    from >= end ||
    (to !== null && (!Number.isFinite(to) || to > end))
  )
    return refuse(
      "film.presentation",
      "presentation",
      ["requested"],
      requested,
      "A second or an interval of the published film",
      `Review position lies outside the published film's 0–${end} s`,
      "Choose a second before the end of the film.",
    );
  const boundary: number = firstBoundary(grid, from);
  const firstFrame: number =
    gridSecond(grid, boundary) === from ? boundary : boundary - 1;
  const endFrame: number =
    to === null ? firstFrame + 1 : firstBoundary(grid, to);
  const observed: AutoMovieFilmPresentation.IObserved = {
    firstFrame,
    endFrame,
    frameCount: grid.frameCount,
    start: gridTimestamp(grid, firstFrame),
    end: gridTimestamp(grid, endFrame),
  };
  return {
    success: true,
    value: {
      observed,
      second: gridSecond(grid, firstFrame),
      cut: identifyCut(cut, grid, observed),
    },
  };
}

/** The first frame boundary at or after a film second. */
function firstBoundary(grid: IPresentationGrid, second: number): number {
  let first: number = 0;
  let last: number = grid.frameCount;
  while (first < last) {
    const middle: number = first + Math.floor((last - first) / 2);
    if (gridSecond(grid, middle) < second) first = middle + 1;
    else last = middle;
  }
  return first;
}
