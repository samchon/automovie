import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieRigSurface,
  IAutoMovieRigSurfacePatch,
} from "@automovie/interface";

/**
 * The surface that a contact of a model states, in the frame of its site, or `null` where it
 * states none.
 *
 * A stated outline is a surface too. The other sizes of a contact shape nothing here.
 */
export function siteSurface(
  { extent, outline, surface }: IAutoMovieAffordance,
): IAutoMovieRigSurface | null {
  if (surface !== undefined) {
    const { frame: _, ...form } = surface;
    return form;
  }
  if (extent !== null)
    return patch(AutoMovieGeometryMath.prepareConvexHull2D()(extent));
  return outline === undefined ? null : patch(outline);
}

function patch(
  outline: readonly IAutoMovieRigSurfacePatch.ICorner[],
): IAutoMovieRigSurface {
  return { type: "patch", outline: outline.map(({ x, z }) => ({ x, z })) };
}
