import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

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
  notes?: IAutoMovieConstructionDiagnostic[],
  accuracyMm?: number,
): IHumanLimbTube {
  const { band } = palm.reach;
  if (!band) return palm;
  // ESTIMATE. Ease the change of support where the two skins cross over
  // a sixteenth of the mean wrist radius, so there is no ridge at zero gap.
  const ease = palm.girdle / 16;
  const stylion: number | undefined = arm.rest?.stations.find(({ girth }) => girth.wristCircumference === 1)?.place;
  const wrist = stylion === undefined ? undefined : arm.frame(stylion);
  let reported = false;
  const shift = (
    point: AutoMovieVector3Tuple, out: AutoMovieVector3Tuple, place: number,
  ): number => {
    const gap: number | null = gapToHumanSkin(arm, point, out, palm.girdle, undefined, accuracyMm === undefined ? undefined : accuracyMm / 10);
    if (gap === null) {
      // The axial projection can be valid even when the outward ray
      // misses the arm. Only the first ring must lie on both skins.
      if (notes && !reported && place === band.from && arm.placeOf(point) !== null) {
        reported = true;
        notes.push({
          node: "palm", contract: "the wrist joins the palm",
          detail: `No radial crossing of the arm at wrist point (${point.join(", ")}) mm. Kept the palm contour.`,
        });
      }
      return 0;
    }
    if (gap === 0) return 0;
    // A straight blend takes support off the carpus as the centre of
    // the palm moves away. Let the outer skin carry more of the join.
    // The arm's share stays between t² and 1 - (1 - t)², so neither
    // side can grow past the two skins. Both ends keep their curvature.
    const progress: number = (place - band.from) / (band.to - band.from);
    let t: number = AutoMovieGeometryUnitStepOperations.smootherstepClamped(1 - progress);
    if (wrist && t < 1) {
      // The palm plane is oblique to the radius. Hold the forearm at
      // its actual crossing on each ray, including the shorter side.
      // ESTIMATE: release over half a wrist radius. A sharply flexed
      // custom hand still reaches its own skin by the end of the band.
      const axial: number = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, wrist.origin), wrist.along) + gap * AutoMovieGeometrySolidVector.dot(out, wrist.along);
      const hold: number = (1 - AutoMovieGeometryUnitStepOperations.smootherstepClamped(axial / (palm.girdle / 2)))
        * (1 - AutoMovieGeometryUnitStepOperations.smootherstepClamped(2 * progress - 1));
      t += (1 - t) * hold;
    }
    return gap * t * (1 + (1 - t) * gap / AutoMovieGeometryMath.hypot(gap, ease));
  };
  return {
    ...palm,
    at: (place, direction) => {
      const own: AutoMovieVector3Tuple = palm.at(place, direction);
      if (place >= band.to) return own;
      // A column runs from the fitted section centre, offset from the bone.
      const { side, front } = palm.frame(place);
      const angle = direction * Math.PI / 180;
      const out = AutoMovieGeometrySolidVector.combine([[AutoMovieGeometryMath.cos(angle), side], [AutoMovieGeometryMath.sin(angle), front]]);
      const way = shift(own, out, place);
      return way === 0 ? own : AutoMovieGeometrySolidVector.add(own, AutoMovieGeometrySolidVector.scale(out, way));
    },
    over: (point, place, contact) => {
      if (place >= band.to) return palm.over(point, place, contact);
      // Start the same ray at the palm skin regardless of how far the
      // query lies inside it. This also keeps a missed projection local.
      let way = 0;
      const own = palm.over(point, place, (skin, centre) => {
        const out = centre && AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(skin, centre));
        if (!out) return contact?.(skin, centre);
        way = shift(skin, out, place);
        contact?.(way === 0 ? skin : AutoMovieGeometrySolidVector.add(skin, AutoMovieGeometrySolidVector.scale(out, way)), centre);
      });
      return own - way;
    },
  };
}
