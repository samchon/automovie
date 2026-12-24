import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
} from "@automovie/interface";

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
    type: "proportional",
    of: on,
    axes: "heading",
    toward: { type: "root" },
    x: { shares: { hipHalfWidth: side === "left" ? left : -left } },
    ...(faces === "toward" ? { yaw: 180 } : {}),
  };
}
