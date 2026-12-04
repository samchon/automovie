import { HUMAN_BEND_SIDE_SIDE } from "./HUMAN_BEND_SIDE_SIDE";
import type { IHumanBendSearchCandidate } from "../../compose/internal/IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "../../compose/internal/IHumanBendSearchScore";

/*
 * Original side-band lexicographic score, allocating an independent wrapper.
 */
export function humanBendSideRanked(
  side: number,
  candidate: IHumanBendSearchCandidate,
): IHumanBendSearchScore {
  return side <= HUMAN_BEND_SIDE_SIDE
    ? {
        get overshoot(): number {
          return candidate.overshoot;
        },
        floor: candidate.floor,
        positive: candidate.positive,
        deviation: candidate.strain + side,
      }
    : { overshoot: 1e9 * (1 + side), deviation: 0 };
}
