import { AutoMovieGeometryIllinois, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieHumanBodyMeasures, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";
import { tapeHumanPoints } from "../../profile-loft/limb/tapeHumanPoints";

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
export function findHumanBustLevel({ cut, stated, neck, low, high }: {
  readonly cut: (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IHumanSkinContour[];
  readonly stated: Pick<IAutoMovieHumanBodyMeasures, "bustPointWidth" | "sideNeckToBustPoint">;
  readonly neck: IAutoMovieVector3;
  readonly low: number;
  readonly high: number;
}): number {
  const round: ReturnType<typeof findHumanSkinTape> = findHumanSkinTape(cut(neck, UP), neck, { left: LEFT, front: FRONT, up: UP });
  if (round === null) throw new Error(`No neck skin at ${JSON.stringify(neck)}.`);
  const side: IAutoMovieVector3 = round.contour.points.reduce((far, one) => (one.x > far.x ? one : far));
  const beside: IHumanSkinContour[] = cut({ x: stated.bustPointWidth / 2, y: high, z: 0 }, LEFT);
  /** The skin of the front at a height, on the line down through the bust point. */
  const frontAt = (height: number): IAutoMovieVector3 => {
    const crossed: IAutoMovieVector3[] = beside.flatMap(({ points, chords }) => chords
      .map(([a, b]) => [points[a]!, points[b]!] as const)
      .filter(([a, b]) => (a.y < height) !== (b.y < height))
      .map(([a, b]) => V.add(a, V.scale(V.subtract(b, a), (height - a.y) / (b.y - a.y)))));
    return crossed.reduce((far, one) => (one.z > far.z ? one : far));
  };
  /** Taut way over the skin in the upright plane through both points. */
  const way = (height: number): number => {
    const point: IAutoMovieVector3 = frontAt(height);
    const ahead: IAutoMovieVector3 = V.normalize({ x: point.x - side.x, y: 0, z: point.z - side.z });
    const flat = (one: IAutoMovieVector3): [number, number] => [V.dot(V.subtract(one, side), ahead), one.y - side.y];
    const end: readonly [number, number] = flat(point);
    // Between both heights, the skin before the straight way.
    const skin: [number, number][] = cut(side, V.cross(UP, ahead)).flatMap(({ points }) => points).map(flat)
      .filter(([out, up]) => up < 0 && up > end[1] && out > end[0] * up / end[1]);
    return tapeHumanPoints([[0, 0], [end[0], end[1]], ...skin]) - Math.sqrt(end[0] * end[0] + end[1] * end[1]);
  };
  const level: number | null = AutoMovieGeometryIllinois.root((height) => way(height) - stated.sideNeckToBustPoint, low, high, TAPE, ROUNDS);
  if (level === null)
    throw new Error(`The tape of ${stated.sideNeckToBustPoint} mm from the neck ends at no height between ${low} and ${high}, where it has ${way(low)} and ${way(high)}.`);
  return level;
}
