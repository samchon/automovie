import { attemptHumanTouchStance } from "./attemptHumanTouchStance";

/*
 * Whether one candidate passes Algorithm 1's try (Vahrenkamp et al. 2013,
 * §V), for a law whose own search asks a yes or no of each place it tries.
 * Parameter reach: The check of one candidate.
 * Parameter candidate: The candidate.
 * Returns: True when the check passes, false on a reach refusal.
 */
export function humanTouchStanceReaches<Candidate, Stance>(
  reach: (candidate: Candidate) => Stance,
  candidate: Candidate,
): boolean {
  return attemptHumanTouchStance(reach, candidate) !== undefined;
}
