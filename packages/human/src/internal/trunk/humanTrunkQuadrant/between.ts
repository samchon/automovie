import type { IAutoMovieArcLengthJet, IAutoMovieHumanTrunkQuadrant, IAutoMovieHumanTrunkSection } from "@automovie/interface";

import { fold } from "./fold";
import { phase } from "./phase";
import { sector } from "./sector";

export function between(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  a: IAutoMovieArcLengthJet,
  b: IAutoMovieArcLengthJet,
  knots: IAutoMovieHumanTrunkQuadrant.BetweenKnots,
  speeds: IAutoMovieHumanTrunkQuadrant.BetweenSpeeds,
  folded: boolean,
): IAutoMovieHumanTrunkQuadrant.BetweenResult {
  // The front stands back and the back forward by the displacement.
  const sign: number = side === "front" ? -1 : 1;
  const shift: ((z: number) => [number, number, number]) | null = folded
    ? (z: number): [number, number, number] => {
        const f: [number, number, number] = fold(s, side, z);
        return [sign * f[0], sign * f[1], sign * f[2]];
      }
    : null;

  return (t: number): [number[], number[], number[]] =>
    sector(a, b, phase(knots[0]), phase(knots[1]), speeds, t, shift);
}
