import {
  AutoMovieGeometryPlanarAreaOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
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
  if (!parts || !base)
    return "surface with an outline that does not cross itself";
  const area: number = Math.abs(
    AutoMovieGeometryPlanarAreaOperations.measureTuplePlanarArea(own),
  );
  const corners: readonly IAutoMovieVector3[] = own.map(([x, z]) => ({
    x,
    y: 0,
    z,
  }));
  return {
    base: siteOf(on), frame: siteOf(of), corners, area,
    arm: Math.max(...corners.map(AutoMovieGeometryVector3.length)),
    length: own.reduce((sum, [x, z], index) => {
      const [nx, nz] = own[(index + 1) % own.length]!;
      return sum + Math.sqrt((nx - x) ** 2 + (nz - z) ** 2);
    }, 0),
    share: ({ place, axes }) =>
      commonArea(
        parts.map((part) =>
          part.map(([x, z]): AutoMovieVector2Tuple => {
            const at: IAutoMovieVector3 = pointAxis(axes, { x, y: 0, z });
            return [place[0]! + at.x, place[2]! + at.z];
          }),
        ),
        base,
      ) / area,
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

  /** Greatest distance of a corner from its origin, metres. */
  readonly arm: number;

  /** Length of its outline, metres. */
  readonly length: number;

  /** Its area, square metres. */
  readonly area: number;

  /** The share of it that lies over the other one, seen along the normal of the other one. */
  readonly share: (seen: Pick<ITrackEnd, "place" | "axes">) => number;
}
