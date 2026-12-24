import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySurfaceGapOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cutConvex } from "../mass-movement/cutConvex";
import { findSite } from "../motion-measuring/findSite";
import { listSolids } from "../motion-measuring/listSolids";
import type { ITouchSide } from "./ITouchSide";

type Body = AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody;

/** The surfaces of each rig that were asked once, by the number of the site. A rig never changes. */
const PREPARED: WeakMap<IAutoMovieResolvedRig, Map<number, Body | null>> = new WeakMap();

/**
 * Take the surface of the site that a frame names, with every hollow that it has, or `null`
 * where it has none on a link.
 */
export function prepareTouchSide(
  rig: IAutoMovieResolvedRig,
  { site, transform }: IAutoMovieResolvedFrameFixed,
): ITouchSide | null {
  if (site < 0) return null;
  const source: ReturnType<typeof sourceOf> = sourceOf(rig, site);
  if (source === null) return null;
  const known: Map<number, Body | null> = PREPARED.get(rig) ?? new Map();
  PREPARED.set(rig, known);
  // What is wrong with a solid is told where its rig is read.
  if (!known.has(site))
    known.set(site, AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(source).value);
  const body: Body | null = known.get(site)!;
  return body &&
    { body, at: source.kind === "terrain" ? null : AutoMovieGeometryRigidTransform.inverse(transform) };
}

/** The surface of a site in the axes of its link, or in those of the world for a ground. */
function sourceOf(
  rig: IAutoMovieResolvedRig,
  site: number,
): IAutoMovieRigSolid | AutoMovieGeometrySurfaceGapOperations.ISurfaceGapPoints | null {
  const { on, surface } = findSite(rig, site);
  if (on.type !== "link") return null;
  if (surface.type === "solid")
    return listSolids(rig).find((one) => one.solid.id === surface.solid)?.solid ??
    null;
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(
    on.frame,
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
