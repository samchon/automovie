import { humanTouchStanceReached } from "./humanTouchStanceReached";

/*
 * Algorithm 1's try of one pose (Vahrenkamp et al. 2013, §V): the candidate's
 * stance when its check passes, nothing when it refuses the reach, for a law
 * whose later candidates build on whether this one reached.
 * Parameter reach: The check of one candidate.
 * Parameter candidate: The candidate.
 * Returns: The stance, or undefined on a reach refusal.
 * A refusal of any other kind, as raised.
 */
export function attemptHumanTouchStance<Candidate, Stance>(
  reach: (candidate: Candidate) => Stance,
  candidate: Candidate,
): Stance | undefined {
  return humanTouchStanceReached(reach, candidate, []);
}
