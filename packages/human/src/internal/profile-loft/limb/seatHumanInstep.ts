import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { gapToHumanSkin } from "./gapToHumanSkin";

/**
 * Carry the top of the heel between the malleoli. Its independent width
 * belongs to the heel pad, not to the bones higher up. Leave the front
 * of the instep free. Both width and tangent match at the start of the
 * turn. The inverse puts cuts and the dive of the leg on this same skin.
 *
 * ESTIMATE: start the turn one quarter of the ankle radius inside the
 * bones. The sides flare below the joint and beyond the ankle bones.
 */
export function seatHumanInstep(foot: IHumanLimbTube, joint: AutoMovieVector3Tuple, half: number, accuracyMm?: number): IHumanLimbTube {
  const [middle, height, ahead] = joint;
  const room = half / 4;
  const end = half * room / (half + room);
  const ratio = room / (half + room);
  const slope = ratio * ratio;
  const shift = (point: AutoMovieVector3Tuple, inverse: boolean): AutoMovieVector3Tuple => {
    const [x, y, z] = point;
    const side = x - middle;
    const down = Math.max(0, height - y);
    const away = Math.max(0, Math.abs(z - ahead) - half / 2);
    const start = half - room + (down * down + away * away) / half;
    const past = Math.abs(side) - start;
    if (past <= 0) return point;
    // Beyond a further half breadth continue on the tangent. Even a
    // query outside the heel then has a unique finite inverse.
    const distance = inverse
      ? past >= end ? half + (past - end) / slope : past * room / (room - past)
      : past >= half ? end + (past - half) * slope : past * room / (room + past);
    return [middle + Math.sign(side) * (start + distance), y, z];
  };
  // The inverse preserves the sign, which suffices to find a crossing.
  const inverse: Pick<IHumanLimbTube, "placeOf" | "over"> = {
    placeOf: (point) => foot.placeOf(shift(point, true)),
    over: (point, place) => foot.over(shift(point, true), place),
  };
  return {
    ...foot,
    at: (place, turn) => shift(foot.at(place, turn), false),
    offset: (point, delta) => {
      const start = shift(point, true);
      return shift(foot.offset ? foot.offset(start, delta) : AutoMovieGeometrySolidVector.add(start, delta), false);
    },
    placeOf: inverse.placeOf,
    bearing: (point, place) => {
      const own = shift(point, true);
      if (own === point) return foot.bearing(point, place);
      const frame = foot.frame(place);
      const ray = AutoMovieGeometrySolidVector.sub(point, frame.origin);
      const out = AutoMovieGeometrySolidVector.unit(ray);
      if (!out) return foot.bearing(own, place);
      const direction = AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.dot(ray, frame.front), AutoMovieGeometrySolidVector.dot(ray, frame.side)) * 180 / Math.PI;
      return { direction, out };
    },
    over: (point, place, contact) => {
      const own = shift(point, true);
      let hit: AutoMovieVector3Tuple | undefined;
      let centre: AutoMovieVector3Tuple | undefined;
      let moved = false;
      const gap = foot.over(own, place, (skin, origin) => {
        hit = shift(skin, false);
        centre = origin && shift(origin, false);
        moved = hit !== skin || centre !== origin || own !== point;
      });
      if (!hit) return gap;
      if (!moved) {
        contact?.(hit, centre ?? foot.frame(place).origin);
        return gap;
      }
      const start = centre ?? foot.frame(place).origin;
      const ray = AutoMovieGeometrySolidVector.sub(point, start);
      // A crossing towards the bone needs the length of the same ray
      // that gives its unit direction. Keep the norm and divide as in V.unit.
      const radius = AutoMovieGeometrySolidVector.norm(ray);
      if (!(radius > 0 && radius < Infinity)) {
        contact?.(hit, start);
        return -AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(start, hit));
      }
      if (gap === 0) {
        contact?.(hit, start);
        return gap;
      }
      const out: AutoMovieVector3Tuple = [ray[0] / radius, ray[1] / radius, ray[2] / radius];
      // The image of a radius need not be straight. Intersect the
      // straight ray of the carried section with the inverse image
      // of the skin. A sloping foot can cross a different section.
      const length = gap > 0 ? undefined : AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, hit));
      const limit = length === undefined ? radius : half + length;
      const root = gapToHumanSkin(inverse, point, out, limit, gap, accuracyMm === undefined ? undefined : accuracyMm / 10);
      if (root !== null) {
        contact?.(AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(out, root)), start);
        return -root;
      }
      // Beyond an end plane only the carried contact is available.
      contact?.(hit, start);
      return Math.sign(gap) * (length ?? AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, hit)));
    },
  };
}

