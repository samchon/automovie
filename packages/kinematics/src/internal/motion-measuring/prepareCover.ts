import { AutoMovieGeometryPlanarAreaOperations } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITrackEnd } from "./ITrackEnd";
import { anchorFrame } from "./anchorFrame";
import { commonArea } from "./commonArea";
import { cutOutline } from "./cutOutline";
import { findSite } from "./findSite";
import { outlineSurface } from "./outlineSurface";
import { pointAxis } from "./pointAxis";

/** Prepare the share of one site's outline that lies over another one, or say what is missing. */
export function prepareCover(
  staging: IAutoMovieResolvedStaging,
  of: IAutoMovieResolvedFrame,
  on: IAutoMovieResolvedFrame,
): ICover | string {
  const outline = (
    frame: IAutoMovieResolvedFrame,
  ): readonly AutoMovieVector2Tuple[] | string => {
    const fixed: IAutoMovieResolvedFrameFixed | null = anchorFrame(frame);
    if (!fixed || fixed.body < 0 || fixed.site < 0)
      return "surface of a frame without a site";
    const { id, surface } = findSite(
      staging.bodies[fixed.body]!.rig,
      fixed.site,
    );
    return outlineSurface(surface) ?? `surface of ${id}`;
  };
  const siteOf = (frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrame => {
    // The outline is stated in the site's own frame, whatever place on it was named.
    const fixed: IAutoMovieResolvedFrameFixed = anchorFrame(frame)!;
    const { on: owner } = findSite(staging.bodies[fixed.body]!.rig, fixed.site);
    return owner.type === "link" ? { ...fixed, transform: owner.frame } : fixed;
  };
  const [own, other] = [outline(of), outline(on)];
  if (typeof own === "string") return own;
  if (typeof other === "string") return other;
  const [parts, base] = [cutOutline(own), cutOutline(other)];
  if (!parts.length || !base.length)
    return "surface with an outline that bounds an area";
  // The loops of an outline that crosses itself would cancel out in its own sum.
  const area: number = parts.reduce(
    (sum, part) =>
      sum +
      Math.abs(AutoMovieGeometryPlanarAreaOperations.measureTuplePlanarArea(part)),
    0,
  );
  const corners: readonly IAutoMovieVector3[] = own.map(([x, z]) => ({
    x,
    y: 0,
    z,
  }));
  return {
    base: siteOf(on),
    frame: siteOf(of),
    corners,
    share: ({ place, axes }, change) => {
      // Keep offsets about the moving origin. Subtracting the translated
      // corner afterwards loses the lever arm on a distant site.
      const offsets: IAutoMovieVector3[][] | undefined = change && [];
      const projected = parts.map((part) => {
        const own = offsets && new Array<IAutoMovieVector3>();
        if (own) offsets!.push(own);
        return part.map(([x, z]): AutoMovieVector2Tuple => {
          const at = pointAxis(axes, { x, y: 0, z });
          own?.push(at);
          return [place[0]! + at.x, place[2]! + at.z];
        });
      });
      const shared = commonArea(projected, base, change && ((triangle, gradient) => {
        // For a corner at r the change is g · (v + w × r).
        for (const [index, { x, y, z }] of offsets![triangle]!.entries()) {
          const dx = gradient[2 * index]!;
          const dz = gradient[2 * index + 1]!;
          change[0] = change[0]! + dx;
          change[2] = change[2]! + dz;
          change[3] = change[3]! + y * dz;
          change[4] = change[4]! + z * dx - x * dz;
          change[5] = change[5]! - y * dx;
        }
      }));
      if (change)
        for (let axis = 0; axis < change.length; ++axis)
          change[axis] = change[axis]! / area;
      return shared / area;
    },
  };
}

/** The outline of one site, ready to be laid over that of another one. */
interface ICover {
  /** The own frame of the site that is covered. */
  readonly base: IAutoMovieResolvedFrame;

  /** The own frame of the site whose surface counts. */
  readonly frame: IAutoMovieResolvedFrame;

  /** Its corners in its own frame. */
  readonly corners: readonly IAutoMovieVector3[];

  /** The share of it that lies over the other one, seen along the normal of the other one. */
  readonly share: (seen: Pick<ITrackEnd, "place" | "axes">, change?: Float64Array) => number;
}
