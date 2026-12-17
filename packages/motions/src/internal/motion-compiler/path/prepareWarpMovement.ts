import { AutoMovieCoreMotionWarp, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionWarp,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare how far a warp moves a point of an authored path at each second.
 *
 * Witkin and Popović, "Motion Warping" (SIGGRAPH 1995), add a displacement that
 * grows over the window. `displace` grows it with time and `skew` with the path
 * travelled. `scale` stretches the travel from the opening point on each axis
 * and adds what an axis without travel leaves over. From the landing on, the
 * whole displacement stays.
 *
 * @param props The mode, the path's opening and landing points, the window, and
 *   the share of the path travelled for a skew.
 * @returns A reader of the shift from the authored point at a second, given the
 *   whole displacement.
 */
export function prepareWarpMovement(props: {
  mode: IAutoMovieMotionWarp.Mode;
  opening: IAutoMovieVector3;
  landing: IAutoMovieVector3;
  start: number;
  land: number;
  skew: ((t: number) => number) | undefined;
}): (
  now: IAutoMovieVector3,
  whole: IAutoMovieVector3,
  t: number,
) => IAutoMovieVector3 {
  const { mode, opening, landing, start, land, skew }: typeof props = props;
  const share: (t: number) => number =
    skew ?? AutoMovieCoreMotionWarp.prepareShare(start, land);
  return (
    now: IAutoMovieVector3,
    whole: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 => {
    if (mode !== "scale" || t >= land)
      return AutoMovieCoreVector3.scale(whole, share(t));
    if (t <= start) return { x: 0, y: 0, z: 0 };
    const { factors, rest }: IAutoMovieMotionWarp.IScale =
      AutoMovieCoreMotionWarp.scale(
        opening,
        landing,
        AutoMovieCoreVector3.add(landing, whole),
      );
    const travel: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      now,
      opening,
    );
    return AutoMovieCoreVector3.addScaled(
      {
        x: (factors.x - 1) * travel.x,
        y: (factors.y - 1) * travel.y,
        z: (factors.z - 1) * travel.z,
      },
      rest,
      share(t),
    );
  };
}
