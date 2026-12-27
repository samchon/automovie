import {
  AutoMovieGeometryUnitStepOperations as U,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { gapToHumanSkin } from "./gapToHumanSkin";

/**
 * Let the palm run out of the forearm, which owns the section of the wrist.
 *
 * Where its band begins the palm lies on the skin of the arm, in place and slope, and from
 * the end of the band on it has its own. Two forms that each stated the wrist would meet in
 * an edge round it.
 *
 * @param arm Skin of the arm, which goes on past the wrist as far as the band of the palm.
 */
export function leadHumanPalm(
  palm: IHumanLimbTube,
  arm: IHumanLimbTube,
): IHumanLimbTube {
  const { band } = palm.reach;
  if (!band) return palm;
  /** Way out from a point to the skin of the arm, and how far the palm still follows it. */
  const read = (
    point: AutoMovieVector3Tuple,
    place: number,
  ): readonly [out: AutoMovieVector3Tuple, gap: number, share: number] | null => {
    if (place >= band.to) return null;
    const { out } = palm.bearing(point, place);
    const gap: number | null = gapToHumanSkin(arm, point, out, palm.girdle);
    return gap === null
      ? null
      : [out, gap, 1 - U.smoothstepBetween(band.from, band.to, place)];
  };
  return {
    ...palm,
    at: (place, direction) => {
      const own: AutoMovieVector3Tuple = palm.at(place, direction);
      const led = read(own, place);
      return led ? V.add(own, V.scale(led[0], led[1] * led[2])) : own;
    },
    over: (point, place) => {
      const own: number = palm.over(point, place);
      const led = read(point, place);
      return led ? (1 - led[2]) * own - led[2] * led[1] : own;
    },
  };
}
