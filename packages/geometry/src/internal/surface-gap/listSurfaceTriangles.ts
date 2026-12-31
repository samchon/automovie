import type {
  IAutoMovieGeometryError,
  IAutoMovieRigSolidGround,
  IAutoMovieRigSolidMesh,
} from "@automovie/interface";

import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import { listGroundCorners } from "./listGroundCorners";
import { listMeshCorners } from "./listMeshCorners";
import { missSurface } from "./missSurface";

/**
 * List the triangles of a solid from which gaps are read, and tell everything that is wrong with them.
 *
 * @returns `null` when it has none.
 */
export function listSurfaceTriangles(
  solid: IAutoMovieRigSolidGround | IAutoMovieRigSolidMesh,
  tell: (finding: IAutoMovieGeometryError) => void,
): ISurfaceTriangles | null {
  const drawn: ISurfaceTriangles | null = solid.kind === "terrain"
    ? drawGround(solid.ground)
    : { ...listMeshCorners(solid, tell, true), floor: null, spread: 0 };
  if (drawn !== null && drawn.corners.length > 0) return drawn;
  tell(missSurface(solid.kind));
  return null;

  function drawGround(ground: IAutoMovieRigSolidGround["ground"]): ISurfaceTriangles | null {
    const read = listGroundCorners(ground, tell);
    return read !== null && read.holds !== "nothing" && ground.rule.kind === "heightfield"
      ? { ...read, grid: ground.rule }
      : read;
  }
}

/** The triangles of a solid with what a gap needs to know of them. */
interface ISurfaceTriangles extends Pick<
  ISurfaceGapBody,
  "holds" | "seeds" | "floor" | "spread" | "grid"
> {
  /** Nine numbers for each triangle. */
  readonly corners: Float64Array;
}
