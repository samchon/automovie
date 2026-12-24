import type {
  IAutoMovieSubdivideSurface,
  IAutoMovieSubdivisionLevel,
  IAutoMovieSubdivisionSurface,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { admitSubdivisionCage } from "./admitSubdivisionCage";
import { evaluateSubdivisionLevel } from "./evaluateSubdivisionLevel";
import { refineSubdivisionLevel } from "./refineSubdivisionLevel";

/**
 * Refine polygon cages into ordered Catmull-Clark quads and evaluate their
 * limits.
 *
 * Choose one through six whole refinement levels. The first level emits one
 * quad per original corner. Each later level emits four per quad. Boundary
 * edges follow edge-only interpolation and semi-sharp crease weights decay as
 * refinement proceeds.
 *
 * The returned positions and limit positions are in cage-local metres. Limit
 * normals and indexed UVs are face-varying. UV chart boundaries stay pinned,
 * and the source-face parameters retain their cage identities. A normal that
 * nothing determines is `[0, 0, 0]`. Unrepresentable output arithmetic throws.
 *
 * @param props The authored cage and number of refinement levels.
 * @returns The generated surface with positions, normals, UVs and parameters.
 */
export function subdivideSurface(
  props: IAutoMovieSubdivideSurface.IProps,
): IAutoMovieSubdivisionSurface {
  if (props.levels < 1)
    throw new Error("subdivision levels must be an integer of at least 1");
  let level: IAutoMovieSubdivisionLevel = admitSubdivisionCage(props.cage);
  for (let step: number = 0; step < props.levels; ++step)
    level = refineSubdivisionLevel(level);
  const surface: IAutoMovieSubdivisionSurface = evaluateSubdivisionLevel(level);
  for (const field of [
    surface.positions,
    surface.limitPositions,
    surface.normals,
    surface.uvs,
  ])
    // Detects overflow of this code's own refinement, not an invalid input.
    if (field?.some(overflowsBinary64))
      throw new Error("Subdivision surface arithmetic must remain finite");
  return surface;
}
