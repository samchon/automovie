import type { IHumanBendSearchCandidate } from "../bend-search/IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "../bend-search/IHumanBendSearchScore";
import { HUMAN_BEND_SIDE_SIDE } from "./HUMAN_BEND_SIDE_SIDE";

/**
 * Rank elbow candidates by the requested bend side and clinical strain.
 *
 * A candidate outside the side band receives a high overshoot score.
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
