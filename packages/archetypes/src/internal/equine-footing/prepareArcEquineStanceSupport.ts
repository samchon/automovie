import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The support rules every stance row shares: hooves on their anchors, a limb
 * folded by a share of its turns, trunk shifts, and the weight transfer that
 * must precede releasing a hoof.
 *
 * Before a hoof leaves the floor the trunk carries the proxy centre of mass
 * (`EquineBodyPose`) at least `EQUINE_STANCE_MARGIN` inside the triangle of the three hooves
 * that stay: the motion skill's rule that weight moves to the next support
 * before the current one is released, judged by the static-stability criterion
 * that the centre of mass projects inside the support.
 */
/** Prepare a hoof's straight swing with the rows' half-sine rise. */
export function prepareArcEquineStanceSupport(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  lift: number,
): (share: number) => IAutoMovieVector3 {
  const between: (share: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from, to);
  return (share: number): IAutoMovieVector3 => {
    const point: IAutoMovieVector3 = between(share);
    return { ...point, y: point.y + lift * Math.sin(Math.PI * share) };
  };
}
