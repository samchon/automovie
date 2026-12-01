import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "./IHumanBendSearchScore";

/*
 * The existing actual candidate-to-score function type.
 */
export type IHumanBendSideRank = (
  candidate: IHumanBendSearchCandidate,
) => IHumanBendSearchScore;
