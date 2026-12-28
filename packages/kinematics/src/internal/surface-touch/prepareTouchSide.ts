import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySurfaceGapOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";
import { findSite } from "../motion-measuring/findSite";
import type { ITouchSide } from "./ITouchSide";
import { solidOfSite } from "./solidOfSite";
import { sourceOfSite } from "./sourceOfSite";

/**
 * Lazily prepared non-solid link site gap bodies (`point`, `patch`, `line`), tied to the lifetime
 * of a body's held `IGaps` map so repeated touch queries reuse one prepared surface without
 * changing `IGaps` keys or preparing unused sites up front.
 */
const SITE_GAPS: WeakMap<
  AutoMovieKinematicsSurfacePreparing.IGaps,
  Map<number, AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody | null>
> = new WeakMap();

/**
 * Take the surface of the site that a frame names, with every hollow that it has, or `null`
 * where it has none on a link.
 *
 * A solid or link-site surface that the body holds already is taken as it is without re-preparing
 * its points or convex hull.
 */
export function prepareTouchSide(
  { rig, gaps }: { readonly rig: IAutoMovieResolvedRig } & Pick<AutoMovieKinematicsSurfacePreparing.ISurfaces, "gaps">,
  { site, transform }: IAutoMovieResolvedFrameFixed,
): ITouchSide | null {
  if (site < 0) return null;
  const { on, surface } = findSite(rig, site);
  if (on.type !== "link") return null;
  const heldMap: AutoMovieKinematicsSurfacePreparing.IGaps | undefined = gaps?.();
  if (heldMap !== undefined) {
    if (surface.type === "solid") {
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
    } else {
      let cached = SITE_GAPS.get(heldMap);
      if (cached === undefined) {
        cached = new Map();
        SITE_GAPS.set(heldMap, cached);
      }
      let held = cached.get(site);
      if (held === undefined) {
        const source = sourceOfSite(rig, site);
        held = source === null
          ? null
          : AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(source).value;
        cached.set(site, held);
      }
      return held && { body: held, at: AutoMovieGeometryRigidTransform.inverse(transform) };
    }
  }
  const source: ReturnType<typeof sourceOfSite> = sourceOfSite(rig, site);
  if (source === null) return null;
  // What is wrong with a solid is told where its rig is read.
  const body: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody | null =
    AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(source).value;
  return body &&
    { body, at: source.kind === "terrain" ? null : AutoMovieGeometryRigidTransform.inverse(transform) };
}
