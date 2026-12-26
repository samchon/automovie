import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_WALL_CORNER } from "./HUMAN_WALL_CORNER";
import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { reachHumanHalf } from "./reachHumanHalf";
import { roundHumanLess } from "./roundHumanLess";
import { sizeHumanThigh } from "./sizeHumanThigh";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Directions in degrees of the points round which the tape goes. */
const TURNS: readonly number[] = Array.from({ length: 42 }, (_, i) => 360 * i / 42);
/** With this share of the way to a corner the corner is the quarter of an ellipse. */
const ROUNDEST: number = 4 * (1 - Math.SQRT1_2);
/** Tapes that agree this closely, in millimetres, are the same to a tailor. */
const TOLERANCE: number = 0.01;
const ROUNDS: number = 24;
/** Girth for a millimetre at one side of a round section. */
const ROUND: number = Math.PI / 2;

type IPoint = readonly [left: number, ahead: number];

/**
 * Shape the section of a thigh at the fold of the buttock from the half of the hip over it.
 *
 * The hip is one section of both thighs, so a thigh is its half first: the skin of the trunk outside, and the plane
 * between the thighs inside. A shorter tape rounds the two corners at that plane. Only what is left then goes in at the
 * outer side, the front and the back (`sizeHumanThigh`). So the skin of a heavy person, whose fold lies close under the
 * seat, runs down from the hip without an edge.
 *
 * @param seat Point of the thigh's bone at the height of the seat.
 * @param clear Way from the middle of the body to the plane at which the thigh ends.
 * @param way Way from the seat down to the fold.
 * @param girth Tape round one thigh at the fold.
 */
export function shapeHumanFold(trunk: IHumanLimbTube, seat: AutoMovieVector3Tuple, clear: number, way: number, girth: number): IHumanFold {
  const halfAt = (turn: number): (corner: number) => IPoint => {
    const { out, skin, wall }: ReturnType<typeof reachHumanHalf> = reachHumanHalf(trunk, seat, clear, turn);
    return (corner) => {
      const radius: number = roundHumanLess(skin, wall, corner * Math.min(skin, wall));
      return [seat[0] + radius * out[0], seat[2] + radius * out[2]];
    };
  };
  const halves: readonly ReturnType<typeof halfAt>[] = TURNS.map(halfAt);
  const lessWith = (corner: number): number => tapeHumanPoints(halves.map((at) => at(corner))) - girth;
  const corner: number = roundCorner(lessWith);
  const points: readonly IPoint[] = halves.map((at) => at(corner));
  const [outside, front, back]: readonly number[] = [
    Math.max(...points.map(([left]) => left)), Math.max(...points.map(([, ahead]) => ahead)), Math.min(...points.map(([, ahead]) => ahead)),
  ];
  const [side, fore, aft]: readonly [number, number, number] = sizeHumanThigh(outside!, lessWith(corner), way, girth);
  const fitted = (behind: number): ((point: IPoint) => IPoint) => {
    const [broad, deep, low]: readonly number[] = [1 - side / (outside! - clear), 1 - fore / (front! - seat[2]), 1 - behind / (seat[2] - back!)];
    return ([left, ahead]) => [clear + broad! * (left - clear), seat[2] + (ahead > seat[2] ? deep! : low!) * (ahead - seat[2])];
  };
  // The tape gives the back.
  let behind: number = aft;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const less: number = tapeHumanPoints(points.map(fitted(behind))) - girth;
    if (Math.abs(less) < TOLERANCE) break;
    behind += less / ROUND;
  }
  const fit: ReturnType<typeof fitted> = fitted(behind);
  return { clear, outside: outside! - side, front: front! - fore, back: back! + behind, at: (turn) => fit(halfAt(turn)(corner)) };
}

/** How far the corners are rounded for the tape, between those of a skin on a plane and those of an ellipse. */
function roundCorner(lessWith: (corner: number) => number): number {
  let [low, high]: [number, number] = [HUMAN_WALL_CORNER, ROUNDEST];
  if (lessWith(low) <= 0) return low;
  if (lessWith(high) >= 0) return high;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const middle: number = (low + high) / 2;
    const less: number = lessWith(middle);
    if (Math.abs(less) < TOLERANCE) return middle;
    if (less > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}
