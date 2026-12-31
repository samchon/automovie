import { AutoMovieGeometryIllinois, AutoMovieGeometryPlanarGeometry, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieHumanBodyMeasures, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";
import { tapeHumanPoints } from "../../profile-loft/limb/tapeHumanPoints";
import { findHumanNeckSection } from "./findHumanNeckSection";

const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FRONT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** The tape is met this closely, in millimetres. */
const TAPE: number = 0.1;
const ROUNDS: number = 30;

/**
 * Height of the bust points, to which the person's tape from the side neck point reaches over the skin
 * (ISO 8559-1 5.4.10), in millimetres. Both points stand half the person's bust point width beside the median.
 * It holds for both sexes, whichever part of the front stands out most.
 *
 * @param cut Outlines of the skin on a plane, in millimetres: left, up and forward.
 * @param neck Any point inside the neck at the height of the side neck points.
 * @param low The bust points stand above this height.
 * @param high They stand below this one.
 */
export function findHumanBustLevel({ cut, stated, neck, support, low, high, owner, axisAt, record, belongs }: {
  readonly cut: (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IHumanSkinContour[];
  readonly stated: Pick<IAutoMovieHumanBodyMeasures, "bustPointWidth" | "sideNeckToBustPoint">;
  readonly neck: IAutoMovieVector3;
  /** Outermost point of the left neck when the base tape has already found it. */
  readonly support?: IAutoMovieVector3;
  /** Axis inside the trunk, in millimetres. A vertical trunk can give its neck alone. */
  readonly axisAt?: (height: number) => IAutoMovieVector3;
  readonly low: number;
  readonly high: number;
  /** Incident part names for a failed tape, indexed by triangle. */
  readonly owner?: (face: number) => string;
  /** For separate sketches the trunk alone carries the chest. */
  readonly belongs?: (face: number) => boolean;
  readonly record?: (height: number, face: number, length: number, side: IAutoMovieVector3, point: IAutoMovieVector3) => void;
}): number {
  const side = support ?? findHumanNeckSection(cut, neck).left;
  const x: number = stated.bustPointWidth / 2;
  /** Same vertical line through the bust point. Locate it on the horizontal
   * section around the trunk so a separate arm cannot supply its front. */
  const frontAt = (height: number): { point: IAutoMovieVector3; face: number } => {
    const center = { ...(axisAt?.(height) ?? neck), y: height };
    const section = findHumanSkinTape(cut(center, UP), center, { left: LEFT, front: FRONT, up: UP });
    if (!section || AutoMovieGeometryPlanarGeometry.placeInRing({ x: 0, y: 0 }, section.hull) <= 0)
      throw new Error(`No trunk skin enclosing its axis at height ${height}.`);
    const { points, chords, faces } = section.contour;
    let best: { point: IAutoMovieVector3; face: number } | undefined;
    for (const [index, [i, j]] of chords.entries()) {
      const a = points[i]!;
      const b = points[j]!;
      if ((a.x < x) === (b.x < x)) continue;
      const point = { x, y: height, z: a.z + (b.z - a.z) * (x - a.x) / (b.x - a.x) };
      if (belongs && !belongs(faces[index]!)) continue;
      if (!best || point.z > best.point.z) best = { point, face: faces[index]! };
    }
    if (!best) throw new Error(`No chest skin at height ${height} and x=${x}.`);
    return best;
  };
  /** Taut way over the skin in the upright plane through both points. */
  const way = (height: number) => {
    const { point, face } = frontAt(height);
    if (point.x === side.x && point.z === side.z) throw new Error(`No upright tape plane at height ${height}.`);
    const ahead: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({ x: point.x - side.x, y: 0, z: point.z - side.z });
    const flat = (one: IAutoMovieVector3): [number, number] => [AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(one, side), ahead), one.y - side.y];
    const end: readonly [number, number] = flat(point);
    const contours = cut(side, AutoMovieGeometryVector3.cross(UP, ahead));
    // Both planes pass through the same triangle at the bust point. A separate
    // section of an arm or the chin cannot carry a tape over the chest.
    const chest = contours.find((one) => one.faces.includes(face)) ?? touching(contours, point);
    const skin: [number, number][] = chest.points.map(flat)
      .filter(([out, up]) => up < 0 && up > end[1] && out > end[0] * up / end[1]);
    return {
      length: tapeHumanPoints([[0, 0], [end[0], end[1]], ...skin]) - Math.sqrt(end[0] * end[0] + end[1] * end[1]),
      point, face, count: contours.length,
    };
  };
  // Remember the two ends for a bracket refusal and the accepted sample
  // for its provenance. None of them needs another pair of cuts.
  const ends: ReturnType<typeof way>[] = [];
  const accepted: ReturnType<typeof way>[] = [];
  const { value } = AutoMovieGeometryIllinois.search((height) => {
    const sample = way(height);
    if (ends.length < 2) ends.push(sample);
    const error: number = sample.length - stated.sideNeckToBustPoint;
    if (Math.abs(error) <= TAPE) accepted.push(sample);
    return error;
  }, low, high, TAPE, ROUNDS);
  if (typeof value !== "number") {
    const tell = ends.map(({ point, face, count }) => `${JSON.stringify(point)} face ${face} ${owner?.(face) ?? ""} of ${count} contours`);
    throw new Error(`The tape of ${stated.sideNeckToBustPoint} mm failed the ${value.type} check between ${low} and ${high}, where it has ${ends.map(({ length }) => length).join(" and ")}. Side ${JSON.stringify(side)}, ends ${tell.join(" / ")}.`);
  }
  const found = accepted.find(({ point }) => point.y === value);
  if (!found) throw new Error(`No tape within ${TAPE} mm at height ${value}.`);
  record?.(value, found.face, found.length, side, found.point);
  return value;
}

/** At a vertex or an edge the two half-open cuts can name different triangles. */
function touching(contours: readonly IHumanSkinContour[], point: IAutoMovieVector3): IHumanSkinContour {
  let least: number = Infinity;
  let best: IHumanSkinContour | undefined;
  for (const contour of contours)
    for (const [i, j] of contour.chords) {
      const start = contour.points[i]!;
      const edge = AutoMovieGeometryVector3.subtract(contour.points[j]!, start);
      const offset = AutoMovieGeometryVector3.subtract(point, start);
      const square: number = AutoMovieGeometryVector3.dot(edge, edge);
      const share: number = square > 0 ? Math.max(0, Math.min(1, AutoMovieGeometryVector3.dot(edge, offset) / square)) : 0;
      const gap = AutoMovieGeometryVector3.subtract(offset, AutoMovieGeometryVector3.scale(edge, share));
      const distance: number = AutoMovieGeometryVector3.dot(gap, gap);
      if (distance < least) {
        least = distance;
        best = contour;
      }
    }
  // Both points came through the same frame, in millimetres. A remote
  // section is never a substitute for a missing chord.
  const rounding = AutoMovieGeometryPlanarGeometry.planarRounding([point, { x: point.z, y: point.y }]);
  if (!best || !(least <= rounding * rounding))
    throw new Error(`No upright cut through ${JSON.stringify(point)}.`);
  return best;
}
