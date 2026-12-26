import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { broadenHumanThigh } from "./broadenHumanThigh";
import { reachHumanHalf } from "./reachHumanHalf";
import { roundHumanCorner } from "./roundHumanCorner";
import { sizeHumanThigh } from "./sizeHumanThigh";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Directions in degrees of the points round which the tape goes. */
const TURNS: readonly number[] = Array.from({ length: 42 }, (_, i) => 360 * i / 42);
/**
 * Powers of the corners at the plane: that of an ellipse, and one that stands as far inside the corner as `HUMAN_WALL_CORNER`
 * does where both sides are equally far, `2 ** (-1 / 9)` against `1 - 0.3 / 4`.
 */
const POWERS: { readonly round: number; readonly flat: number } = { round: 2, flat: 9 };
/** Tapes that agree this closely, in millimetres, are the same to a tailor. */
const TOLERANCE: number = 0.01;
const ROUNDS: number = 24;
/** Girth for a millimetre at one side of a round section. */
const ROUND: number = Math.PI / 2;

type IPoint = readonly [left: number, ahead: number];

/** The farthest points of a section. */
interface IBounds {
  readonly inside: number;
  readonly outside: number;
  readonly front: number;
  readonly back: number;
}

/**
 * Shape the section of a thigh at the fold of the buttock from the half of the hip over it.
 *
 * The hip is one section of both thighs, so a thigh is its half first: the skin of the trunk outside, and the plane
 * between the thighs inside. The outer side and the front go out from there (`broadenHumanThigh`). A shorter tape rounds
 * the two corners at that plane, up to an ellipse. Only what is left then goes in at the three other sides
 * (`sizeHumanThigh`). So the skin of a heavy person, whose fold lies close under the seat, runs down from the hip without
 * an edge.
 *
 * @param seat Point of the thigh's bone at the height of the seat.
 * @param clear Way from the middle of the body to the plane at which the thigh ends.
 * @param way Way from the seat down to the fold.
 * @param girth Tape round one thigh at the fold.
 */
export function shapeHumanFold(trunk: IHumanLimbTube, seat: AutoMovieVector3Tuple, clear: number, way: number, girth: number): IHumanFold {
  /** @param flat 1 where the corners are those of a skin that lies flat on the plane, 0 where they are an ellipse's. */
  const halfAt = (turn: number): (flat: number) => IPoint => {
    const { out, skin, wall }: ReturnType<typeof reachHumanHalf> = reachHumanHalf(trunk, seat, clear, turn);
    return (flat) => {
      const radius: number = roundHumanCorner(skin, wall, 1 / (flat / POWERS.flat + (1 - flat) / POWERS.round));
      return [seat[0] + radius * out[0], seat[2] + radius * out[2]];
    };
  };
  const halves: readonly ReturnType<typeof halfAt>[] = TURNS.map(halfAt);
  const lessWith = (flat: number): number => tapeHumanPoints(halves.map((at) => at(flat))) - girth;
  const hip: IBounds = boundsOf(halves.map((at) => at(1)));
  const out: ReturnType<typeof broadenHumanThigh> = broadenHumanThigh(hip.outside, clear, way, girth);
  // What the side and the front go out makes the tape longer, and the corners take that first.
  const flat: number = flattenCorner((one) => lessWith(one) + ROUND * (out.side + out.front));
  const points: readonly IPoint[] = halves.map((at) => at(flat));
  const { inside, outside, front, back }: IBounds = boundsOf(points);
  const [side, fore, aft]: readonly [number, number, number] = sizeHumanThigh(out, lessWith(flat));
  /** Each side is drawn from the bone to its place. A round inner side stands a little beside the plane and goes to it. */
  const fitted = (behind: number): ((point: IPoint) => IPoint) => {
    const [inner, outer, deep, low]: readonly number[] = [
      (seat[0] - clear) / (seat[0] - inside), 1 - side / (outside - seat[0]), 1 - fore / (front - seat[2]), 1 - behind / (seat[2] - back)];
    return ([left, ahead]) => [seat[0] + (left < seat[0] ? inner! : outer!) * (left - seat[0]), seat[2] + (ahead > seat[2] ? deep! : low!) * (ahead - seat[2])];
  };
  // The tape gives the back.
  let behind: number = aft;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const less: number = tapeHumanPoints(points.map(fitted(behind))) - girth;
    if (Math.abs(less) < TOLERANCE) break;
    behind += less / ROUND;
  }
  const fit: ReturnType<typeof fitted> = fitted(behind);
  return {
    clear, outside: outside - side, front: front - fore, back: back + behind, flat,
    seat: { outside: hip.outside, front: hip.front, back: hip.back, flat: 1 },
    at: (turn) => fit(halfAt(turn)(flat)),
  };
}

function boundsOf(points: readonly IPoint[]): IBounds {
  const [left, ahead]: readonly number[][] = [points.map((point) => point[0]), points.map((point) => point[1])];
  return { inside: Math.min(...left!), outside: Math.max(...left!), front: Math.max(...ahead!), back: Math.min(...ahead!) };
}

/** How flat the skin lies on the plane for the tape, which is the longer the flatter it does. It is found out, or the sides would take the rest. */
function flattenCorner(lessWith: (flat: number) => number): number {
  let [low, high]: [number, number] = [0, 1];
  if (lessWith(high) <= 0) return high;
  if (lessWith(low) >= 0) return low;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const middle: number = (low + high) / 2;
    if (lessWith(middle) > 0) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}
