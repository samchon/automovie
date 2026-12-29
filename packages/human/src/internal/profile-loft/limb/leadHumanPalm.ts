import {
  AutoMovieGeometryMath as M,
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
  // ESTIMATE. Ease the change of support where the two skins cross over
  // a sixteenth of the mean wrist radius, so there is no ridge at zero gap.
  const ease = palm.girdle / 16;
  const shift = (
    point: AutoMovieVector3Tuple, out: AutoMovieVector3Tuple, place: number,
  ): number => {
    const gap: number | null = gapToHumanSkin(arm, point, out, palm.girdle);
    if (!gap) return 0;
    // A straight blend takes support off the carpus as the centre of
    // the palm moves away. Let the outer skin carry more of the join.
    // The arm's share stays between t² and 1 - (1 - t)², so neither
    // side can grow past the two skins. Both ends keep their curvature.
    const t = U.smootherstepClamped((band.to - place) / (band.to - band.from));
    return gap * t * (1 + (1 - t) * gap / M.hypot(gap, ease));
  };
  return {
    ...palm,
    at: (place, direction) => {
      const own: AutoMovieVector3Tuple = palm.at(place, direction);
      if (place >= band.to) return own;
      // A column runs from the fitted section centre, offset from the bone.
      const { side, front } = palm.frame(place);
      const angle = direction * Math.PI / 180;
      const out = V.combine([[M.cos(angle), side], [M.sin(angle), front]]);
      const way = shift(own, out, place);
      return way === 0 ? own : V.add(own, V.scale(out, way));
    },
    over: (point, place, contact) => {
      if (place >= band.to) return palm.over(point, place, contact);
      // Start the same ray at the palm skin regardless of how far the
      // query lies inside it. This also keeps a missed projection local.
      let way = 0;
      const own = palm.over(point, place, (skin, centre) => {
        const out = centre && V.unit(V.sub(skin, centre));
        if (!out) return contact?.(skin, centre);
        way = shift(skin, out, place);
        contact?.(way === 0 ? skin : V.add(skin, V.scale(out, way)), centre);
      });
      return own - way;
    },
  };
}
