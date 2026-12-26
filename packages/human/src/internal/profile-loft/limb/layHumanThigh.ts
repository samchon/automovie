import { AutoMovieGeometrySolidVector as V, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_WALL_CORNER } from "./HUMAN_WALL_CORNER";
import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { meetHumanRing } from "./meetHumanRing";
import { reachHumanHalf } from "./reachHumanHalf";
import { roundHumanLess } from "./roundHumanLess";
import { runHumanFold } from "./runHumanFold";

/** Two sections this far apart, in bones, tell how the skin runs on. */
const NEAR: number = 1e-3;
/** Directions round the thigh, in degrees, in which its way past the plane is read. */
const ROUND: readonly number[] = Array.from({ length: 24 }, (_, i) => 15 * i);
/** Directions of the points that stand for the outline of the fold. Its chords lie within a tenth of a millimetre of a thigh that is 300 mm deep. */
const RING: readonly number[] = Array.from({ length: 180 }, (_, i) => 2 * i);

/** Share of the way from the seat to the fold on which the skin turns out of the buttock into the thigh, where nothing holds it. ESTIMATE, as the next two. */
const EVEN: number = 0.5;
/** The least one, where bands hold the fold. The seat stays full down to it. */
const CLOSE: number = 0.35;
/** Radius of that turn in millimetres, as tight as the skin gets without an edge. A fold is tighter, but a short way over a heavy thigh has no room for it. */
const TIGHT: number = 32;

/**
 * Lay the skin of the thigh on the hip, whose sections both share.
 *
 * At the seat, where the tape of the hip lies, the two thighs are the two halves of the
 * trunk. Below it each one leaves its half in place and slope and has the section of the fold where
 * the tape of the thigh lies, so the buttock runs out into the thigh and neither tape reads
 * a second skin. Behind it reaches that section higher up beside the lowest point of the fold (`runHumanFold`). From there it passes into its own section. Above the seat the half goes on up, for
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
  /** The way from the seat down to the fold in one direction. */
  const ways: Map<number, IWay> = new Map();
  const wayAt = (turn: number): IWay => {
    const known: IWay | undefined = ways.get(turn);
    if (known) return known;
    const [x, , z]: AutoMovieVector3Tuple = V.add(thigh.at(tape, turn), moreAt(turn));
    const { rise, held }: ReturnType<typeof runHumanFold> = runHumanFold(fold, [x, z], ahead);
    const foot: number = tape - rise * (tape - seat);
    const [from, to]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [half(seat, turn), below(foot, turn)];
    const span: number = (foot - seat) / NEAR;
    const [leave, reach]: AutoMovieVector3Tuple[] = [V.scale(V.sub(from, half(seat - NEAR, turn)), span), V.scale(V.sub(below(foot + NEAR, turn), to), span)];
    // Two parabolas with both places and both slopes, which meet at the bend. Halfway they bend evenly, where a cubic bends
    // most at its ends and shows an edge at the seat of a heavy person.
    const change: AutoMovieVector3Tuple = V.sub(to, from);
    const [across, down]: [number, number] = [V.norm([change[0], 0, change[2]]), change[1]];
    const rest: number = EVEN - held * (EVEN - Math.min(EVEN, Math.max(CLOSE, 2 * TIGHT * across / (down * down))));
    const bend: number = 1 - rest;
    const own: IWay = {
      foot, bend, from, leave: leave!, to, reach: reach!,
      upper: V.scale(V.combine([[1, change], [-bend - rest / 2, leave!], [-rest / 2, reach!]]), 1 / bend),
      lower: V.scale(V.combine([[1, change], [-bend / 2, leave!], [-rest - bend / 2, reach!]]), -1 / rest),
    };
    ways.set(turn, own);
    return own;
  };
  return {
    ...thigh,
    at: (place, turn) => {
      if (place >= free) return thigh.at(place, turn);
      if (place >= tape) return below(place, turn);
      if (place <= seat) return half(place, turn);
      const { foot, bend, from, leave, to, reach, upper, lower }: IWay = wayAt(turn);
      if (place >= foot) return below(place, turn);
      const t: number = (place - seat) / (foot - seat);
      return t < bend
        ? V.combine([[1, from], [t, leave], [t * t, upper]])
        : V.combine([[1, to], [t - 1, reach], [(1 - t) * (1 - t), lower]]);
    },
  };
}

/** Two parabolas from the seat to the fold, which meet at a share of the way. */
interface IWay {
  /** Where the fold lies on the leg. */
  readonly foot: number;
  readonly bend: number;
  /** Skin at both ends, with the way that it runs on there. */
  readonly from: AutoMovieVector3Tuple;
  readonly leave: AutoMovieVector3Tuple;
  readonly to: AutoMovieVector3Tuple;
  readonly reach: AutoMovieVector3Tuple;
  /** What the square of the way from either end adds. */
  readonly upper: AutoMovieVector3Tuple;
  readonly lower: AutoMovieVector3Tuple;
}
