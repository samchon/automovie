import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySurfaceGapOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";
import { findSite } from "../motion-measuring/findSite";
import type { ITouchSide } from "./ITouchSide";
import type { PinnedFrame } from "./PinnedFrame";
import { solidOfSite } from "./solidOfSite";
import { sourceOfSite } from "./sourceOfSite";

/**
 * Take the surface of the site that a frame names, with every hollow that it has, or `null`
 * where it has none on a link.
 *
 * A solid that the body holds already is taken as it is without re-preparing its points or convex
 * hull.
 */
export function prepareTouchSide(
  { rig, gaps }: { readonly rig: IAutoMovieResolvedRig } & Pick<AutoMovieKinematicsSurfacePreparing.ISurfaces, "gaps">,
  { site, transform, pin }: PinnedFrame,
): ITouchSide | null {
  if (site < 0) return null;
  const { on, surface } = findSite(rig, site);
  if (on.type !== "link" && !pin) return null;
  if (surface.type === "solid") {
    const heldMap: AutoMovieKinematicsSurfacePreparing.IGaps | undefined = gaps?.();
    if (heldMap !== undefined) {
      const held = heldMap.get(surface.solid);
      if (held !== undefined) {
        if (held === null) return null;
        const terrain: boolean =
          solidOfSite(rig, site, surface.solid)?.kind === "terrain";
        return {
          body: held,
          at: terrain ? null : AutoMovieGeometryRigidTransform.inverse(transform),
        };
      }
    }
  }
  const source: ReturnType<typeof sourceOfSite> = sourceOfSite(rig, site, pin);
  if (source === null) return null;
  // What is wrong with a solid is told where its rig is read.
  const body: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody | null =
    AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(source).value;
  return body &&
    { body, at: source.kind === "terrain" ? null : AutoMovieGeometryRigidTransform.inverse(transform) };
}
