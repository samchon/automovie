import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySurfaceGapOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";
import type { ITouchSide } from "./ITouchSide";
import { sourceOfSite } from "./sourceOfSite";

/**
 * Take the surface of the site that a frame names, with every hollow that it has, or `null`
 * where it has none on a link.
 *
 * A solid that the body holds already is taken as it is.
 */
export function prepareTouchSide(
  { rig, gaps }: { readonly rig: IAutoMovieResolvedRig } & Pick<AutoMovieKinematicsSurfacePreparing.ISurfaces, "gaps">,
  { site, transform }: IAutoMovieResolvedFrameFixed,
): ITouchSide | null {
  const source: ReturnType<typeof sourceOfSite> = sourceOfSite(rig, site);
  if (source === null) return null;
  const held: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody | null | undefined =
    source.kind === "points" ? undefined : gaps?.().get(source.id);
  // What is wrong with a solid is told where its rig is read.
  const body: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody | null = held === undefined
    ? AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(source).value
    : held;
  return body &&
    { body, at: source.kind === "terrain" ? null : AutoMovieGeometryRigidTransform.inverse(transform) };
}
