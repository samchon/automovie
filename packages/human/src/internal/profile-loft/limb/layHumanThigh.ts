import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_WALL_CORNER } from "./HUMAN_WALL_CORNER";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { gapToHumanSkin } from "./gapToHumanSkin";
import { roundHumanLess } from "./roundHumanLess";

/** The trunk's skin is looked for this far from the bone of the thigh, as a share of the trunk's mean radius. */
const LOOK: number = 2;
/** Two sections this far apart, in bones, tell how the skin runs on. */
const NEAR: number = 1e-3;
/** Directions in degrees at which the inner side of the thigh is looked for. */
const INNER: readonly number[] = Array.from({ length: 25 }, (_, i) => -60 + 5 * i);

/**
 * Lay the skin of the thigh on the hip, whose sections both share.
 *
 * At the seat, where the tape of the hip lies, the two thighs are the two halves of the
 * trunk. Below it each one leaves its half in place and slope and has its own section where
 * the tape of the thigh lies, so the buttock runs out into the thigh and neither tape reads
 * a second skin. Above the seat the half goes on up, for the end of the thigh to dive under.
 *
 * @param seat Place on the leg of the greatest section of the hip.
 * @param tape Place on the leg from which on the thigh has its own skin.
 */
export function layHumanThigh(thigh: IHumanLimbTube, trunk: IHumanLimbTube, seat: number, tape: number): IHumanLimbTube {
  /** The two thighs stand apart by twice this below the crotch. A half ends there too. */
  const inner: number = Math.min(...INNER.map((turn) => thigh.at(tape, turn)[0]));
  const half = (place: number, turn: number): AutoMovieVector3Tuple => {
    const { origin, side, front } = thigh.frame(place);
    const angle: number = turn * Math.PI / 180;
    const out: AutoMovieVector3Tuple = V.combine([[AutoMovieGeometryMath.cos(angle), side], [AutoMovieGeometryMath.sin(angle), front]]);
    const far: number = LOOK * trunk.girdle;
    const skin: number = gapToHumanSkin(trunk, origin, out, far) ?? far;
    const middle: number = out[0] < 0 ? Math.min(far, (inner - origin[0]) / out[0]) : far;
    return V.add(origin, V.scale(out, roundHumanLess(skin, middle, HUMAN_WALL_CORNER * thigh.girdle)));
  };
  /** Both ends of the way between, with the way that the skin runs on there, by direction. */
  const ends: Map<number, readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple]> = new Map();
  const endsAt = (turn: number): NonNullable<ReturnType<typeof ends.get>> => {
    const known = ends.get(turn);
    if (known) return known;
    const [from, to]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [half(seat, turn), thigh.at(tape, turn)];
    const span: number = (tape - seat) / NEAR;
    const own = [
      from, V.scale(V.sub(from, half(seat - NEAR, turn)), span),
      to, V.scale(V.sub(thigh.at(tape + NEAR, turn), to), span),
    ] as const;
    ends.set(turn, own);
    return own;
  };
  return {
    ...thigh,
    at: (place, turn) => {
      if (place >= tape) return thigh.at(place, turn);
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
