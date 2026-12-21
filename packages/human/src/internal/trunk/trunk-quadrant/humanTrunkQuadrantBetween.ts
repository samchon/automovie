import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { humanTrunkQuadrantFold } from "./humanTrunkQuadrantFold";
import { humanTrunkQuadrantPhase } from "./humanTrunkQuadrantPhase";
import { humanTrunkQuadrantSector } from "./humanTrunkQuadrantSector";
import type { humanTrunkQuadrantWeights } from "./humanTrunkQuadrantWeights";
import { prepareHumanTrunkQuadrantSector } from "./prepareHumanTrunkQuadrantSector";

/**
 * The sector of the canonical left side between two guides as a function
 * of phase, the displacement carried along when the sector lies where it
 * acts.
 *
 * @param s The section's measures.
 * @param side The quadrant the sector lies on.
 * @param a Jet of the guide at the sector's start, without the displacement.
 * @param b Jet of the guide at its end, without the displacement.
 * @param knots Knots of the two guides.
 * @param speeds Speeds of the two guides, mm per radian.
 * @param folded Whether the displacement acts on the sector.
 * @returns The sector's jet at a phase.
 */
export function humanTrunkQuadrantBetween(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  a: IAutoMovieArcLengthJet,
  b: IAutoMovieArcLengthJet,
  knots: IAutoMovieHumanTrunkQuadrant.BetweenKnots,
  speeds: IAutoMovieHumanTrunkQuadrant.BetweenSpeeds,
  folded: boolean,
  basis?: (t: number) => ReturnType<typeof humanTrunkQuadrantWeights>,
): IAutoMovieHumanTrunkQuadrant.BetweenResult {
  // The front stands back and the back forward by the displacement.
  const sign: number = side === "front" ? -1 : 1;
  const shift: ((z: number) => [number, number, number]) | null = folded
    ? (z: number): [number, number, number] => {
        const f: [number, number, number] = humanTrunkQuadrantFold(s, side, z);
        return [sign * f[0], sign * f[1], sign * f[2]];
      }
    : null;

  // Only ring assembly owns fixed knots and immutable guide jets. Public
  // phase readers may change their inputs between calls.
  if (basis === undefined)
    return (t: number): IAutoMovieHumanTrunkQuadrant.SectorResult =>
      humanTrunkQuadrantSector(
        a, b, humanTrunkQuadrantPhase(knots[0]), humanTrunkQuadrantPhase(knots[1]), speeds, t, shift,
      );
  return prepareHumanTrunkQuadrantSector(
    a, b, humanTrunkQuadrantPhase(knots[0]), humanTrunkQuadrantPhase(knots[1]), speeds, shift, basis,
  );
}
