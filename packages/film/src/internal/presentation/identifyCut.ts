import type { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";
import type { IPresentationGrid } from "./IPresentationGrid";
import { prepareCutIdentification } from "./prepareCutIdentification";

/**
 * Identify the one entry of a reported cut that owns all the frames.
 *
 * The cut is parsed JSON of any shape, so each member is tested before it is used. A cut
 * that leaves out a frame of the film identifies nothing.
 */
export function identifyCut(
  cut: unknown,
  grid: IPresentationGrid | null,
  observed: AutoMovieFilmPresentation.IObserved | null,
): AutoMovieFilmPresentation.IPlacement["cut"] {
  return prepareCutIdentification(cut, grid)(observed);
}
