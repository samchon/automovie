import { AutoMovieGeometrySolidVector as V, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_WALL_CORNER } from "./HUMAN_WALL_CORNER";
import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { meetHumanRing } from "./meetHumanRing";
import { reachHumanHalf } from "./reachHumanHalf";
import { roundHumanLess } from "./roundHumanLess";

/** Two sections this far apart, in bones, tell how the skin runs on. */
const NEAR: number = 1e-3;
/** Directions round the thigh, in degrees, in which its way past the plane is read. */
const ROUND: readonly number[] = Array.from({ length: 24 }, (_, i) => 15 * i);
/** Directions of the points that stand for the outline of the fold. Its chords lie within a tenth of a millimetre of a thigh that is 300 mm deep. */
const RING: readonly number[] = Array.from({ length: 180 }, (_, i) => 2 * i);

/**
 * Lay the skin of the thigh on the hip, whose sections both share.
 *
 * At the seat, where the tape of the hip lies, the two thighs are the two halves of the
 * trunk. Below it each one leaves its half in place and slope and has the section of the fold where
 * the tape of the thigh lies, so the buttock runs out into the thigh and neither tape reads
 * a second skin. From there it passes into its own section. Above the seat the half goes on up, for
 * the end of the thigh to dive under.
 *
 * @param places On the leg: the greatest section of the hip, the tape of the thigh, and where on the thigh has its own skin.
 */
export function layHumanThigh(
  thigh: IHumanLimbTube, trunk: IHumanLimbTube, fold: IHumanFold, [seat, tape, free]: readonly [seat: number, tape: number, free: number],
): IHumanLimbTube {
  /** Middle of the thigh's own section, from which its directions go. Those of the hip and the fold go from there too, or a corner of the one would pass into a side of the other. */
  const middle = (place: number): AutoMovieVector3Tuple => {
    const [left, height]: AutoMovieVector3Tuple = thigh.at(place, 90);
    return [left, height, thigh.at(place, 0)[2]];
  };
  const [left, , ahead]: AutoMovieVector3Tuple = middle(seat);
  const half = (place: number, turn: number): AutoMovieVector3Tuple => {
    const origin: AutoMovieVector3Tuple = [left, thigh.frame(place).origin[1], ahead];
    const { out, skin, wall }: ReturnType<typeof reachHumanHalf> = reachHumanHalf(trunk, origin, fold.clear, turn);
    return V.add(origin, V.scale(out, roundHumanLess(skin, wall, HUMAN_WALL_CORNER * thigh.girdle)));
  };
  const ring: readonly (readonly [left: number, ahead: number])[] = RING.map((turn) => fold.at(turn));
  const inside: AutoMovieVector3Tuple = middle(tape);
  /** Skin of the fold at the level of the tape, less the thigh's own skin, by direction. */
  const more: Map<number, AutoMovieVector3Tuple> = new Map();
  const moreAt = (turn: number): AutoMovieVector3Tuple => {
    const known = more.get(turn);
    if (known) return known;
    const own: AutoMovieVector3Tuple = V.sub(meetHumanRing(ring, inside, turn), thigh.at(tape, turn));
    more.set(turn, own);
    return own;
  };
  const between = (place: number, turn: number): AutoMovieVector3Tuple =>
    V.add(thigh.at(place, turn), V.scale(moreAt(turn), 1 - U.smoothstepBetween(0, 1, (place - tape) / (free - tape))));
  let [level, past]: [number, number] = [Number.NaN, 0];
  /** The fold is flatter on the plane than the thigh, so on the way between them the skin would pass it. */
  const below = (place: number, turn: number): AutoMovieVector3Tuple => {
    const point: AutoMovieVector3Tuple = between(place, turn);
    if (place !== level) [level, past] = [place, Math.max(0, ...ROUND.map((one) => fold.clear - between(place, one)[0]))];
    if (past === 0) return point;
    const [bone]: AutoMovieVector3Tuple = thigh.frame(place).origin;
    return [bone - roundHumanLess(bone - point[0], bone - fold.clear, Math.min(past, HUMAN_WALL_CORNER * thigh.girdle)), point[1], point[2]];
  };
  /** Both ends of the way between, with the way that the skin runs on there, by direction. */
  const ends: Map<number, readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple]> = new Map();
  const endsAt = (turn: number): NonNullable<ReturnType<typeof ends.get>> => {
    const known = ends.get(turn);
    if (known) return known;
    const [from, to]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [half(seat, turn), below(tape, turn)];
    const span: number = (tape - seat) / NEAR;
    const own = [
      from, V.scale(V.sub(from, half(seat - NEAR, turn)), span),
      to, V.scale(V.sub(below(tape + NEAR, turn), to), span),
    ] as const;
    ends.set(turn, own);
    return own;
  };
  return {
    ...thigh,
    at: (place, turn) => {
      if (place >= free) return thigh.at(place, turn);
      if (place >= tape) return below(place, turn);
      if (place <= seat) return half(place, turn);
      const t: number = (place - seat) / (tape - seat);
      const [from, leave, to, reach] = endsAt(turn);
      // Two parabolas with both places and both slopes, which meet halfway. They bend evenly, where a cubic bends most
      // at its ends and shows an edge at the seat of a heavy person.
      const left: number = 1 - t;
      return t < 0.5
        ? V.combine([[1 - 2 * t * t, from], [2 * t * t, to], [t - 1.5 * t * t, leave], [-0.5 * t * t, reach]])
        : V.combine([[2 * left * left, from], [1 - 2 * left * left, to], [0.5 * left * left, leave], [1.5 * left * left - left, reach]]);
    },
  };
}
