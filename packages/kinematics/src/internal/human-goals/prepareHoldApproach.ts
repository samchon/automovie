import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IHoldApproach } from "./IHoldApproach";

/**
 * Prepare the way of a part from the pose beneath to a hold and back, at minimum
 * jerk and at rest at both ends.
 *
 * @param standoff How far off the surface the middle of the way leads, null for a straight way.
 */
export function prepareHoldApproach(
  begin: number, arrival: number, departure: number, end: number,
  standoff: { readonly normal: Vector; readonly distance: number } | null = null,
): (filmSecond: number) => IHoldApproach {
  const { share } = Sampling.prepareMinimumJerk();
  return (t) => {
    const touch: boolean = arrival <= t && t <= departure;
    const near: number = touch ? 1 : t < arrival ? (t - begin) / (arrival - begin) : (end - t) / (end - departure);
    const s: number = share(near);
    // The bow rises and falls once, at rest at both ends of the way.
    const bow: number = standoff ? standoff.distance * share(1 - Math.abs(2 * near - 1)) : 0;
    return { share: s, touch, place: (rest, held) => touch ? held : {
      position: standoff
        ? V.addScaled(V.prepareLerp(rest.position, held.position)(s), Q.rotateVector(held.rotation, standoff.normal), bow)
        : V.prepareLerp(rest.position, held.position)(s),
      rotation: Q.prepareSlerp(rest.rotation, held.rotation)(s),
    } };
  };
}
