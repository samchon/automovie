import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import { preparePartOpeningPassage } from "./preparePartOpeningPassage";

/**
 * Give the polygons of an opening that stay free in one state of its controls, in the plane
 * of the wall, metres (`+X` across, `+Y` up). Controls that `state` leaves out stand at home.
 *
 * The solids of the opening's own model are seen along the depth of the wall, so a leaf
 * that stands open still covers its thickness. A blocker in world coordinates counts where
 * it reaches the depth of the wall or of those solids. A carried object elsewhere in the
 * room leaves the opening free.
 *
 * Outer rings run against the clock and holes with it. A blocked opening gives an empty
 * list, and a state that the model does not admit gives `null` with its findings.
 */
export function evaluatePartOpeningPassage(
  opening: IAutoMovieGeometryPartSpaceCompiled.IOpening,
  state: Readonly<Record<string, number>>,
  extraBlockers: readonly IAutoMoviePhysicalShape[] = [],
): ReturnType<ReturnType<typeof preparePartOpeningPassage>> {
  return preparePartOpeningPassage(opening, extraBlockers)(state);
}
