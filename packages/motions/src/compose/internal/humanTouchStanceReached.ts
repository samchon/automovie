import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A candidate's stance, or nothing with its reach refusal kept: Algorithm 1's
 * try of one base pose. Any other error propagates.
 */
export function humanTouchStanceReached<Candidate, Stance>(
  reach: (candidate: Candidate) => Stance,
  candidate: Candidate,
  refused: AutoMovieMotionHumanRefusal[],
): Stance | undefined {
  try {
    return reach(candidate);
  } catch (error: unknown) {
    if (
      !(error instanceof AutoMovieMotionHumanRefusal) ||
      error.kind !== "reach"
    )
      throw error;
    refused.push(error);
    return undefined;
  }
}
