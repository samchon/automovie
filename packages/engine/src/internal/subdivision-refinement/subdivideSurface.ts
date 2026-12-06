import type { IAutoMovieSubdivideSurface, IAutoMovieSubdivisionLevel, IAutoMovieSubdivisionSurface } from "@automovie/interface";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { admitSubdivisionCage } from "./admitSubdivisionCage";
import { evaluateSubdivisionLevel } from "./evaluateSubdivisionLevel";
import { MAX_LEVELS } from "./MAX_LEVELS";
import { refineSubdivisionLevel } from "./refineSubdivisionLevel";

export function subdivideSurface(
  props: IAutoMovieSubdivideSurface.IProps,
): IAutoMovieSubdivisionSurface {
  if (props.levels < 1 || props.levels > MAX_LEVELS)
    throw new Error(
      `subdivision levels must be an integer from 1 to ${MAX_LEVELS}`,
    );
  let level: IAutoMovieSubdivisionLevel = admitSubdivisionCage(props.cage);
  for (let step: number = 0; step < props.levels; ++step)
    level = refineSubdivisionLevel(level);
  const surface: IAutoMovieSubdivisionSurface = evaluateSubdivisionLevel(
    level,
  );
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
