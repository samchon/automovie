import { AutoMovieGeometrySolidVector as V, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_WALL_CORNER } from "./HUMAN_WALL_CORNER";
import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { reachHumanHalf } from "./reachHumanHalf";
import { roundHumanLess } from "./roundHumanLess";

/** Two sections this far apart, in bones, tell how the skin runs on. */
const NEAR: number = 1e-3;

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
  const half = (place: number, turn: number): AutoMovieVector3Tuple => {
    const { origin } = thigh.frame(place);
    const { out, skin, wall }: ReturnType<typeof reachHumanHalf> = reachHumanHalf(trunk, origin, fold.clear, turn);
    return V.add(origin, V.scale(out, roundHumanLess(skin, wall, HUMAN_WALL_CORNER * thigh.girdle)));
  };
  const level: number = thigh.frame(tape).origin[1];
  /** Skin of the fold at the level of the tape, less the thigh's own skin, by direction. */
  const more: Map<number, AutoMovieVector3Tuple> = new Map();
  const moreAt = (turn: number): AutoMovieVector3Tuple => {
    const known = more.get(turn);
    if (known) return known;
    const [left, ahead]: readonly [number, number] = fold.at(turn);
    const own: AutoMovieVector3Tuple = V.sub([left, level, ahead], thigh.at(tape, turn));
    more.set(turn, own);
    return own;
  };
  const below = (place: number, turn: number): AutoMovieVector3Tuple =>
    V.add(thigh.at(place, turn), V.scale(moreAt(turn), 1 - U.smoothstepBetween(0, 1, (place - tape) / (free - tape))));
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
