import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { smoothHumanShare } from "./smoothHumanShare";

/** Nail of a digit, laid on the digit's skin. */
export interface IHumanNail {
  /** Half the breadth of the plate, in millimetres. */
  readonly wide: number;
  /** Half the angle that the plate spans round the digit, in degrees. */
  readonly span: number;
  /** Place on the digit at a share of the plate's length. */
  placeAt(share: number): number;

  /** Distance from the middle of the plate at a share of its length: 1 at the root and at the free edge. */
  far(share: number): number;
  /** The same across the plate too: 1 on its outline, more outside. `x` counts halves of its breadth. */
  distance(share: number, x: number): number;
  /** How far the plate has left the skin beside it at a share of its length: nothing at the root, wholly at the free edge. */
  free(share: number): number;
  /** Way out of the digit's skin. */
  out(place: number, direction: number): AutoMovieVector3Tuple;
}

/** The outline is a superellipse of these powers, round at the root and nearly straight at the free edge. */
export const HUMAN_NAIL_BLUNT = { root: 2.8, edge: 5 } as const;

/** From this share of its length on the plate leaves the banks, which are gone after the second share. */
const FREE = { from: 0.62, over: 0.22 } as const;
const ROUNDS: number = 30;
/** Steps over which the slope of the skin is read: in bones and in degrees. */
const STEP = { place: 0.004, turn: 1 } as const;

/**
 * Lay the outline of a nail on the back of a digit. Before the free edge the
 * tip closes round, so distances there are measured over the skin and not along
 * the bone.
 */
export function layHumanNail({ nail: { from, to, breadth }, joints, skin: { stations } }: IHumanDigitForm, tube: IHumanLimbTube): IHumanNail {
  const [first, last]: [number, number] = [joints.length - 1 + from, joints.length - 1 + to];
  const seat: number = stations.at(-1)!.place;
  const { side }: IHumanRigFrame = tube.frame(seat);
  const aside = (turn: number): number => V.dot(V.sub(tube.at(seat, turn), tube.at(seat, 90)), side);
  const wide: number = breadth * (aside(0) - aside(180)) / 2;
  let [low, high]: [number, number] = [0, 90];
  for (let round: number = 0; round < ROUNDS; ++round) {
    const half: number = (low + high) / 2;
    if ((aside(90 - half) - aside(90 + half)) / 2 < wide) low = half;
    else high = half;
  }
  const placeAt = (share: number): number => first + share * (last - first);
  const edge: AutoMovieVector3Tuple = tube.at(last, 90);
  const far = (share: number): number =>
    (share > 1 ? 1 + V.norm(V.sub(tube.at(Math.min(tube.reach.to, placeAt(share)), 90), edge)) / wide : Math.abs(2 * share - 1));
  return {
    wide, span: (low + high) / 2, far, placeAt,
    distance: (share, x) => {
      const power: number = share < 0.5 ? HUMAN_NAIL_BLUNT.root : HUMAN_NAIL_BLUNT.edge;
      return AutoMovieGeometryMath.pow(AutoMovieGeometryMath.pow(far(share), power) + AutoMovieGeometryMath.pow(Math.abs(x), power), 1 / power);
    },
    free: (share) => smoothHumanShare((share - FREE.from) / FREE.over),
    out: (place, direction) => {
      const end: number = Math.min(tube.reach.to, place + STEP.place);
      const along: AutoMovieVector3Tuple = V.sub(tube.at(end, direction), tube.at(end - 2 * STEP.place, direction));
      const round: AutoMovieVector3Tuple = V.sub(tube.at(place, direction + STEP.turn), tube.at(place, direction - STEP.turn));
      const way: AutoMovieVector3Tuple = V.unit(V.cross(round, along)) ?? tube.frame(place).front;
      const { out } = tube.bearing(tube.at(place, direction), place);
      return V.dot(way, out) < 0 ? V.scale(way, -1) : way;
    },
  };
}
