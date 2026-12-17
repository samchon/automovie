import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "./IHumanBendSearchScore";

/**
 * The ranking `solve` takes: overshoot first, then the strain, deferred to its
 * certified lower bound where the candidate carries one. The overshoot is
 * passed on unread, bounded by the candidate's `floor`.
 *
 * @param candidate The candidate.
 *
 * @returns Its score, whose comparisons are the same as with the strain and the
 * overshoot read at once.
 */
export function humanBendSearchStrained(
  candidate: IHumanBendSearchCandidate,
): IHumanBendSearchScore {
  return candidate.least === undefined
    ? {
        get overshoot(): number {
          return candidate.overshoot;
        },
        floor: candidate.floor,
        positive: candidate.positive,
        deviation: candidate.strain,
      }
    : {
        get overshoot(): number {
          return candidate.overshoot;
        },
        floor: candidate.floor,
        positive: candidate.positive,
        deviation: candidate.least,
        exact: (): number => candidate.strain,
      };
}
