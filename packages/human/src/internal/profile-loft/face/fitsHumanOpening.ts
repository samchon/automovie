import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { humanNostrilCentre } from "./humanNostrilCentre";
import { isSimpleHumanOutline } from "./isSimpleHumanOutline";

/**
 * A replacement cut must straddle its site and have open sections wound in
 * the direction of the measured cut. Both section planes have a horizontal
 * x axis. Count crossings in that plane to locate the eye or nostril centre.
 *
 * A passage may turn behind its opening. The nostril's second section
 * forms the exposed rim. A socket has two posterior rings before the
 * equator used by the globe and lid connector.
 * Neighbouring sections must reach one another and their corresponding
 * edges must sweep an oriented strip in the local frame of each span.
 *
 * @param toleranceMm Normal distance allowed at the measured attachment.
 * @param reject Records the failed operation in the selected builder's finding.
 */
export function fitsHumanOpening(
  { rows, detail, start, end, places, corners, turns: creases }: IHumanSkinSketch,
  site: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
  winding: 1 | -1,
  tilt?: number,
  reject: (reason: string) => false = () => false,
  toleranceMm: number = 1000 * HUMAN_SKIN_ACCURACY,
): boolean {
  if (!start || !end || !rows || rows.length < 3 || !rows[0] || rows[0].length < 3)
    return reject("A closed cut requires two poles and at least three rings of three points.");
  // A cell length and the total station interval must fit in binary64
  // before the loft can divide either into physical spans.
  if (detail > 0 && detail < Infinity) {
    if (places && (places.length !== rows.length ||
      !places.every((place, i) => i === 0 || place > places[i - 1]!) ||
      (places.at(-1)! - places[0]!) === Infinity))
      return reject("Supply one increasing longitudinal place for each ring.");
  } else return reject("The cut needs a positive, representable cell length.");
  const column = (index: number): boolean =>
    Number.isInteger(index) && index >= 0 && index < rows[0]!.length;
  if ((corners && !corners.every(column)) || creases?.some(({ row, points }) =>
    !Number.isInteger(row) || row < 0 || row >= rows.length || !points.every(column)))
    return reject("A corner or turn addresses a missing ring or column.");
  const anchor: number = tilt === undefined ? 2 : 1;
  const slope: number = tilt ?? 0;
  const tolerance: number = toleranceMm * Math.sqrt(1 + slope * slope);
  const height = (point: AutoMovieVector3Tuple): number =>
    (point[1] - site[1]) * direction[2] - (point[2] - site[2]) * direction[1];
  // In the basal frame height is minus the distance ahead. Subtract
  // the plane's rise before comparing either side of the aperture.
  const depth = (point: AutoMovieVector3Tuple): number =>
    AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, site), direction) - slope * height(point);
  const span: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(end, start));
  // The two closing fans must span a representable distance.
  const crosses: boolean = span > 0 && span < Infinity && depth(start) < 0 && depth(end) > 0;
  if (!crosses) return reject("The poles must straddle the attachment in the direction of the cut.");
  let prior: { row: IHumanSkinSketch["rows"][number]; middle: AutoMovieVector3Tuple; reach: number } | undefined;
  for (let section = 0; section < rows.length; ++section) {
    const row = rows[section]!;
    if (!row || !row.at(-1))
      return reject(`Ring ${section} is missing its closing edge.`);
    if (row.length !== rows[0]!.length)
      return reject(`Ring ${section} has ${row.length} columns. Expected ${rows[0]!.length}.`);
    let near: number = Infinity;
    let far: number = -Infinity;
    let previous: AutoMovieVector3Tuple = row.at(-1)!;
    let y: number = height(previous);
    // In a nostril y is minus the distance ahead. Undo the tilt before
    // following the medial lean of the passage at this section.
    const centre: number = tilt === undefined
      ? site[0]
      : humanNostrilCentre(
          site[0],
          tilt * y - AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(previous, site), direction),
        );
    let x: number = previous[0] - centre;
    let area: number = 0;
    let turns: number = 0;
    let distinct: boolean = !prior;
    let sx = 0;
    let sy = 0;
    let sz = 0;
    const ring: AutoMovieVector2Tuple[] = [];
    for (let i: number = 0; i < row.length; ++i) {
      const point: AutoMovieVector3Tuple = row[i]!;
      if (!point) return reject(`Ring ${section} has no point at column ${i}.`);
      if (section === anchor || (tilt !== undefined && section <= anchor + 1)) {
        const offset: number = depth(point);
        near = Math.min(near, offset);
        far = Math.max(far, offset);
      }
      if (!distinct) {
        const other: AutoMovieVector3Tuple = prior!.row[i]!;
        distinct =
          point[0] !== other[0] || point[1] !== other[1] || point[2] !== other[2];
      }
      if (
        point[0] === previous[0] &&
        point[1] === previous[1] &&
        point[2] === previous[2]
      )
        return reject(`Ring ${section} repeats a point at column ${i}.`);
      const nextX: number = point[0] - centre;
      const nextY: number = height(point);
      if (x === nextX && y === nextY)
        return reject(`Ring ${section} loses an edge in projection at column ${i}.`);
      ring.push([point[0], nextY]);
      const cross: number = x * nextY - y * nextX;
      area += cross;
      if (y <= 0 && nextY > 0 && cross > 0) ++turns;
      if (y > 0 && nextY <= 0 && cross < 0) --turns;
      previous = point;
      x = nextX;
      y = nextY;
      sx += point[0] - site[0];
      sy += point[1] - site[1];
      sz += point[2] - site[2];
    }
    // The projected area is a sum of determinants and can overflow.
    if (distinct && (turns === 0 || turns === winding) && winding * area > 0 && winding * area < Infinity) {
      if (section === anchor && turns !== winding)
        return reject(`Ring ${anchor} must surround the attachment centre.`);
    } else return reject(`Ring ${section} must advance with winding ${winding}.`);
    if (!isSimpleHumanOutline(ring))
      return reject(`Ring ${section} crosses itself in the attachment plane.`);
    // The canthus can extend behind the equator on the temporal side.
    // Only the nostril has an entirely planar attachment.
    if (tilt === undefined) {
      if (section === anchor && (near > tolerance || far < -tolerance))
        return reject(`The socket equator misses the globe centre plane. Its depth spans ${near} to ${far} mm.`);
    } else if (section === anchor && (near < -tolerance || far > tolerance))
      return reject(`The nostril rim misses its tilted plane by ${Math.max(-near, far) / Math.sqrt(1 + slope * slope)} mm.`);
    else if ((section === anchor - 1 && far >= 0) || (section === anchor + 1 && near <= 0))
      return reject(`Ring ${section} lies across the nostril rim. Keep the first and third rings on opposite sides.`);
    const scale = 1 / row.length;
    const middle: AutoMovieVector3Tuple = [
      site[0] + sx * scale, site[1] + sy * scale, site[2] + sz * scale,
    ];
    // Crossing the attachment plane does not put each pole beyond
    // its own terminal ring. Use that ring's area vector, since the
    // passage turns away from the attachment on the way to its dome.
    if (section === 0 || section === rows.length - 1) {
      const pole = section === 0 ? start : end;
      const axis = section === 0 ? AutoMovieGeometrySolidVector.sub(middle, pole) : AutoMovieGeometrySolidVector.sub(pole, middle);
      let volume = 0;
      let priorRay = AutoMovieGeometrySolidVector.sub(row.at(-1)!, pole);
      for (let i = 0; i < row.length; ++i) {
        const ray = AutoMovieGeometrySolidVector.sub(row[i]!, pole);
        const normal = AutoMovieGeometrySolidVector.cross(priorRay, ray);
        const area = AutoMovieGeometrySolidVector.dot(normal, normal);
        if (!(area > 0 && area < Infinity))
          return reject(`The pole fan at ring ${section} collapses at column ${i}.`);
        volume += AutoMovieGeometrySolidVector.dot(normal, axis);
        priorRay = ray;
      }
      if (!(winding * volume > 0 && winding * volume < Infinity))
        return reject(`The pole at ring ${section} must close beyond its oriented section.`);
    }
    const reach: number = row.reduce((far, point) => Math.max(far, AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, middle))), 0);
    if (prior) {
      if (AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(middle, prior.middle)) > prior.reach + reach)
        return reject(`Ring ${section} does not reach its predecessor.`);
      for (let i = 0; i < row.length; ++i) {
        const j: number = (i + 1) % row.length;
        if (!oriented(prior.row[i]!, prior.row[j]!, row[i]!, row[j]!))
          return reject(`The cut folds between rings ${section - 1} and ${section} at column ${i}. Preserve column order through the bend.`);
      }
    }
    prior = { row, middle, reach };
  }
  return true;
}

/**
 * The normal of a bilinear strip is affine in its two coordinates.
 * Project onto the plane normal to its centre normal. All four corners
 * must keep positive area there, including the closing span of a ring.
 */
function oriented(
  a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple,
  c: AutoMovieVector3Tuple, d: AutoMovieVector3Tuple,
): boolean {
  const first: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(b, a);
  const last: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(d, c);
  const left: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(c, a);
  const right: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(d, b);
  const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.add(first, last), AutoMovieGeometrySolidVector.add(left, right));
  return AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.cross(first, left)) > 0 &&
    AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.cross(first, right)) > 0 &&
    AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.cross(last, left)) > 0 &&
    AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.cross(last, right)) > 0;
}
