import {
  AutoMovieGeometryRigidTransform,
  type AutoMovieGeometrySurfaceGapOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cutConvex } from "../mass-movement/cutConvex";
import { findSite } from "../motion-measuring/findSite";
import { solidOfSite } from "./solidOfSite";

/**
 * The surface of a site in the axes of its link, or in those of the world for a ground, or `null`
 * where it has none on a link. A number below 0 names no site.
 */
export function sourceOfSite(
  rig: IAutoMovieResolvedRig,
  site: number,
  pin?: IAutoMovieRigidTransform,
): IAutoMovieRigSolid | AutoMovieGeometrySurfaceGapOperations.ISurfaceGapPoints | null {
  if (site < 0) return null;
  const { on, surface } = findSite(rig, site);
  const local = on.type === "link" ? on.frame : pin;
  if (!local) return null;
  if (surface.type === "solid") return solidOfSite(rig, site, surface.solid);
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(
    local,
  );
  const parts = (
    all: readonly (readonly IAutoMovieVector3[])[],
    radius: number,
  ): AutoMovieGeometrySurfaceGapOperations.ISurfaceGapPoints =>
    ({
      kind: "points",
      parts: all.map((points) => points.map(place)),
      radius,
      disc: null,
    });
  if (surface.type === "point") return parts([[{ x: 0, y: 0, z: 0 }]], 0);
  if (surface.type === "patch") return parts(cutConvex(surface.outline), 0);
  const { points, closed, radius } = surface;
  return parts(points.flatMap((point: IAutoMovieVector3, index: number) => {
    const next: IAutoMovieVector3 | undefined = points[index + 1] ?? (closed ? points[0] : undefined);
    return next === undefined ? [] : [[point, next]];
  }), radius);
}
