import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { smoothHumanShare } from "./smoothHumanShare";

/**
 * The plate against the skin that carries it, as shares of half its breadth. It
 * stands out of the skin by its own thickness and dives under the folds at its root and
 * sides. ESTIMATE: a nail plate is 0.3 to 0.65 mm thick, which this gives from the
 * little finger to the thumb. The fold is that of one woman.
 */
const PLATE: number = 0.1;
const FOLD: number = 0.23;
/** The same at the free end, where a short plate lies flush with the tip. */
const FLUSH: number = 0.12;
/** From this share of its length on the plate leaves the folds. */
const FREE: number = 0.65;
/**
 * The plate is stiff, so it bends down less than the tip under it: beyond FREE it
 * keeps this share of the height between the skin and its own straight way on.
 * Own: the free edge then ends square over the skin and not in it.
 */
const STIFF: number = 0.45;
/** Share of the plate's length before FREE from which the straight way is read. */
const LEVEL: number = 0.15;
/** Way from the edge over which the plate rises out of the fold, as such a share too. */
const RISE: number = 0.26;
/** Depth of the body under the edge and under the middle of the plate, in millimetres. */
const RIM: number = 0.6;
const BODY: number = 1.8;
/** The outline is a superellipse of these powers, round at the root and nearly straight at the free edge. */
const BLUNT = { root: 2.8, edge: 5 } as const;
/** Breadth at the free edge before it rounds off, against that at the root. */
const TAPER: number = 0.88;

/** Sketches as shares of the plate's length, and their points as shares of half its breadth. */
const PLACES: readonly number[] = [0.02, 0.06, 0.13, 0.25, 0.4, 0.55, 0.7, 0.82, 0.91, 0.965, 0.99];
const ACROSS: readonly number[] = [-1, -0.85, -0.6, -0.3, 0, 0.3, 0.6, 0.85, 1];
const DETAIL: number = 1.4;
const ROUNDS: number = 30;

/** Draw the nail on the back of a digit's skin. */
export function drawHumanNail(
  { nail: { from, to, breadth }, joints, skin: { stations } }: IHumanDigitForm, tube: IHumanLimbTube,
): AutoMovieGeometryLoftAssembly.ISketch {
  const [first, last]: [number, number] = [joints.length - 1 + from, joints.length - 1 + to];
  const wide: number = breadth * widthAt(tube, stations.at(-1)!.place) / 2;
  const far = (share: number): number => Math.abs(2 * share - 1);
  const power = (share: number): number => (share < 0.5 ? BLUNT.root : BLUNT.edge);
  /** Height of the plate over the skin: its thickness inside, less the fold along the root and the sides. The free edge ends flush with the skin. */
  const lift = (share: number, x: number): number => {
    const inside: number = 1 - AutoMovieGeometryMath.pow(AutoMovieGeometryMath.pow(far(share), power(share)) + AutoMovieGeometryMath.pow(Math.abs(x), power(share)), 1 / power(share));
    const way: number = Math.min(1, Math.max(0, inside / RISE));
    const fold: number = FOLD + (FLUSH - FOLD) * smoothHumanShare((share - FREE) / (1 - FREE));
    return wide * (PLATE - fold * (1 - way) ** 2);
  };
  const at = (share: number): number => first + share * (last - first);
  const [bed, edge]: AutoMovieVector3Tuple[] = [FREE - LEVEL, FREE].map((share) => backAt(tube, at(share), 0));
  /**
   * Point at a height over the bed of the plate. Beyond FREE the bed keeps the
   * curve across the digit that it has there, since the tip narrows and the plate
   * does not. `under` is a height from the tip's own skin, in which the body rests.
   */
  const put = (share: number, x: number, height: number, under: boolean = false): AutoMovieVector3Tuple => {
    const place: number = at(share);
    const { front }: IHumanRigFrame = tube.frame(place);
    if (share <= FREE) return V.add(backAt(tube, place, x), V.scale(front, height));
    const on: AutoMovieVector3Tuple = V.scale(V.sub(edge!, bed!), (share - FREE) / LEVEL);
    const drop: number = Math.max(0, V.dot(V.sub(V.add(edge!, on), backAt(tube, place, 0)), front));
    return V.add(V.add(backAt(tube, at(FREE), x), on), V.scale(front, height - (under ? 1 : 1 - STIFF) * drop));
  };
  const rows: AutoMovieVector3Tuple[][] = PLACES.map((share) => {
    const half: number = wide * (1 - (1 - TAPER) * share) * AutoMovieGeometryMath.pow(1 - AutoMovieGeometryMath.pow(far(share), power(share)), 1 / power(share));
    const top = (x: number, under: number): AutoMovieVector3Tuple => put(share, x * half, lift(share, x) - under, under > 0);
    return [top(-0.94, RIM), ...ACROSS.map((x) => top(x, 0)), top(0.94, RIM), top(0, BODY)];
  });
  return {
    detail: DETAIL, rows, corners: [0, ACROSS.length + 1],
    start: put(0, 0, wide * (PLATE - FOLD) - RIM / 2),
    end: V.scale(V.add(put(1, 0, wide * (PLATE - FLUSH)), put(1, 0, wide * (PLATE - FLUSH) - RIM, true)), 0.5),
  };
}

/** Breadth of the skin at a place, from side to side. */
function widthAt(tube: IHumanLimbTube, place: number): number {
  const { origin, side }: IHumanRigFrame = tube.frame(place);
  const [one, other]: number[] = [0, 180].map((turn) => V.dot(V.sub(tube.at(place, turn), origin), side));
  return Math.abs(one! - other!);
}

/** Point of the skin on the back of a digit at a distance beside the middle of the skin. */
function backAt(tube: IHumanLimbTube, place: number, x: number): AutoMovieVector3Tuple {
  const { side }: IHumanRigFrame = tube.frame(place);
  const middle: AutoMovieVector3Tuple = V.scale(V.add(tube.at(place, 0), tube.at(place, 180)), 0.5);
  let [low, high]: [number, number] = [0, 180];
  for (let round: number = 0; round < ROUNDS; ++round) {
    const turn: number = (low + high) / 2;
    if (V.dot(V.sub(tube.at(place, turn), middle), side) > x) low = turn;
    else high = turn;
  }
  return tube.at(place, (low + high) / 2);
}
