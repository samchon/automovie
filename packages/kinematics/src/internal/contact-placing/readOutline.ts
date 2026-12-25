import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ISitePlace } from "../mass-movement/ISitePlace";
import { listSurfaceShapes } from "../mass-movement/listSurfaceShapes";
import type { IPlanePoint } from "./IPlanePoint";

const LINK: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const hull: ReturnType<typeof AutoMovieGeometryMath.prepareConvexHull2D> = AutoMovieGeometryMath.prepareConvexHull2D();

/**
 * Convex parts of a surface, as they are seen along the normal of the frame that a relation names on
 * it: one corner for a point, two for an edge, more for an area.
 *
 * An outline with a hollow gives triangles, and a solid the hull of all its faces. `null` is a
 * frame without a surface, and a ground that is drawn by its heights, which reaches as far as a
 * chain does.
 *
 * @param tolerance Metres to which a round border is drawn.
 */
export function readOutline(
  staging: IAutoMovieResolvedStaging, frame: IAutoMovieResolvedFrame, tolerance: number,
): readonly (readonly IPlanePoint[])[] | null {
  if (frame.type !== "fixed" || frame.body === -1 || frame.site === -1)
    return null;
  const { rig } = staging.bodies[frame.body]!;
  const site = rig.rig.sites![frame.site]!;
  const { on, surface } = site;
  const shape = surface.type === "solid" && on.type === "link"
    ? rig.rig.links.find(({ id }) => id === on.id)?.solids.find(
        ({ id }) => id === surface.solid,
      )
    : undefined;
  if (surface.type === "solid" && (!shape ||
    shape.kind === "terrain"))
    return null;
  const place: ISitePlace = {
    site,
    at: on.type === "link" ? on.frame : frame.transform,
    solid: shape ? { shape, at: LINK } : null,
  };
  const shapes = listSurfaceShapes(place, frame.transform, [], tolerance).map((
    one,
  ) => one.map((
    { x, z },
  ) => ({ x, y: 0, z }))).filter(
    (one) => one.length,
  );
  return shape ? [hull(shapes.flat())] : shapes;
}
