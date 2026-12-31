import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentGroundGeometry,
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
 * An outline with a hollow gives triangles, and a solid the hull of all its faces. A ground
 * is stated in world coordinates. Only the placement of the supporting frame can map it.
 *
 * @param tolerance Metres to which a round border is drawn.
 * @param terrain Project a world ground into the supporting plane, absent for a moving end.
 */
export function readOutline(
  staging: IAutoMovieResolvedStaging, frame: IAutoMovieResolvedFrame, tolerance: number,
  terrain?: (ground: IAutoMovieEnvironmentGroundGeometry) => readonly (readonly IPlanePoint[])[] | null,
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
  if (shape?.kind === "terrain") return terrain?.(shape.ground) ?? null;
  if (surface.type === "solid" && !shape) return null;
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

export namespace readOutline {
  export type Reader = (...args: Parameters<typeof readOutline>) => ReturnType<typeof readOutline>;

  /** Keep local outlines for one placement. Terrain projection also depends on the supporting pose. */
  export function prepare(): Reader {
    const byFrame = new Map<IAutoMovieResolvedFrame, Map<number, ReturnType<typeof readOutline>>>();
    return (staging, frame, tolerance, terrain) => {
      let known = byFrame.get(frame);
      const prior = known?.get(tolerance);
      if (prior !== undefined) return prior;
      let projected = false;
      const result = readOutline(staging, frame, tolerance, (ground) => {
        projected = true;
        return terrain?.(ground) ?? null;
      });
      if (!projected) {
        if (!known) byFrame.set(frame, known = new Map());
        known.set(tolerance, result);
      }
      return result;
    };
  }
}
