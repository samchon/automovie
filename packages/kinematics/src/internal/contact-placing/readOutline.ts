import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieResolvedFrameFixed, IAutoMovieResolvedStaging, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";

const PRODUCER = "AutoMovieKinematicsContactPlacing.place";

/**
 * Corners of a flat surface in the frame that a relation names on it: one for a point, those
 * of the outline for a patch, and `null` for a frame without a surface.
 */
export function readOutline(
  staging: IAutoMovieResolvedStaging, { body, site, transform }: IAutoMovieResolvedFrameFixed, statement: number,
): IAutoMovieStagingResult<readonly IAutoMovieVector3[] | null> {
  if (body === -1 || site === -1) return { success: true, value: null };
  const { id, on, surface } = staging.bodies[body]!.rig.rig.sites![site]!;
  // @todo Read lines, solids and loose parts. Nearest places on a round one come from caps
  // and strips in place of discs. An end on a bar or on a barrel needs them.
  if (on.type !== "link" || surface.type === "line" || surface.type === "solid")
    return refuseWay(PRODUCER, {
      kind: "unsupported",
      value: on.type === "link" ? surface.type : on.type,
      expected: "A site on a link whose surface is a point or a flat patch",
      reason: `No place on the surface of "${id}" is chosen yet.`,
      fix: "Hold the direction at a value, or state a flat site there.",
    }, ["statements", statement]);
  const place = AutoMovieGeometryRigidTransform.preparePoint(AutoMovieGeometryRigidTransform.prepareRelative(transform)(on.frame));
  return {
    success: true,
    value: (surface.type === "point" ? [{ x: 0, z: 0 }] : surface.outline).map(({ x, z }) => place({ x, y: 0, z })),
  };
}
