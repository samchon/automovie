import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * The plate against the skin that carries it, as shares of half its breadth. It
 * stands out of the skin by its own thickness and dives under the folds at its
 * sides and its root. ESTIMATE: a nail plate is 0.3 to 0.65 mm thick, which this
 * gives from the little finger to the thumb. The fold is that of one woman.
 */
const PLATE: number = 0.13;
const FOLD: number = 0.33;
/** Way from the edge over which the plate rises out of the fold, as such a share too. */
const RISE: number = 0.28;
/** Depth of the body under the edge and under the middle of the plate, in millimetres. */
const RIM: number = 0.6;
const BODY: number = 1.8;
/** The outline is a superellipse of this power, blunter than an ellipse. */
const BLUNT: number = 2.8;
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
  const put = (place: number, x: number, lift: number): AutoMovieVector3Tuple => {
    const point: AutoMovieVector3Tuple = backAt(tube, place, x);
    return V.add(point, V.scale(tube.frame(place).front, lift));
  };
  /** Height of the plate over the skin: its thickness inside, less the fold along the root and the sides. */
  const lift = (share: number, x: number): number => {
    const inside: number = 1 - (far(Math.min(share, 0.5)) ** BLUNT + Math.abs(x) ** BLUNT) ** (1 / BLUNT);
    const way: number = Math.min(1, Math.max(0, inside / RISE));
    return wide * (PLATE - FOLD * (1 - way) ** 2);
  };
  const rows: AutoMovieVector3Tuple[][] = PLACES.map((share) => {
    const place: number = first + share * (last - first);
    const half: number = wide * (1 - (1 - TAPER) * share) * (1 - far(share) ** BLUNT) ** (1 / BLUNT);
    const top = (x: number, under: number): AutoMovieVector3Tuple => put(place, x * half, lift(share, x) - under);
    return [top(-0.94, RIM), ...ACROSS.map((x) => top(x, 0)), top(0.94, RIM), top(0, BODY)];
  });
  return {
    detail: DETAIL, rows, corners: [0, ACROSS.length + 1],
    start: put(first, 0, wide * (PLATE - FOLD) - RIM / 2), end: put(last, 0, wide * PLATE - RIM / 2),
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
