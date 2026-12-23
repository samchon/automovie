import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSite,
} from "@automovie/interface";

import { sided } from "../social-act/sided";

/** Where a sole stands as the set is entered. */
export function entered(side: AutoMovieHumanSide): IAutoMovieMotionFrameTargetSite {
  return { type: "site", site: sided("sole", side) };
}

/**
 * A sole ahead of where it was entered, or behind it, by leg lengths: a thigh and a shank each.
 *
 * @param side The foot.
 * @param legs Leg lengths ahead; behind when negative.
 */
export function ahead(side: AutoMovieHumanSide, legs: number): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional", of: entered(side), axes: "heading", z: { shares: { thigh: legs, shank: legs } },
  };
}

/** A sole out to its own side of where it was entered, by leg lengths. */
export function aside(side: AutoMovieHumanSide, legs: number): IAutoMovieMotionFrameTargetProportional {
  const out: number = side === "left" ? legs : -legs;
  return {
    type: "proportional", of: entered(side), axes: "heading", x: { shares: { thigh: out, shank: out } },
  };
}

/**
 * A sole beside the middle of the performer, level with where it was entered.
 *
 * @param side The foot.
 * @param width Distance between the two feet in widths of the shoulders.
 */
export function under(side: AutoMovieHumanSide, width: number): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional", of: { type: "root" }, axes: "heading",
    x: { shares: { shoulderHalfWidth: side === "left" ? width : -width } },
    y: { from: entered(side) }, z: { from: entered(side) },
  };
}

/**
 * One foot's place on a raised surface, a hip's half width from its middle.
 *
 * The surface may be turned any way about the vertical: the performer stands before it or
 * with the back to it, and the place takes its heading from where they stand.
 *
 * @param on The surface.
 * @param side The foot.
 * @param faces Whether the performer looks at the surface or away from it.
 */
export function onSurface(
  on: IAutoMovieMotionFrameTargetSite,
  side: AutoMovieHumanSide,
  faces: "toward" | "away",
): IAutoMovieMotionFrameTarget {
  // +Z points at the performer, so +X lies to the right of one who looks at the surface.
  const left: number = faces === "toward" ? -1 : 1;
  return {
    type: "proportional", of: on, axes: "heading", toward: { type: "root" },
    x: { shares: { hipHalfWidth: side === "left" ? left : -left } },
    ...(faces === "toward" ? { yaw: 180 } : {}),
  };
}
