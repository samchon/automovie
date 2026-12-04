import type { IHumanBendSearchCandidate } from "../../compose/internal/IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "../../compose/internal/IHumanBendSearchScore";

/*
 * The existing actual candidate-to-score function type.
 */
export type IHumanBendSideRank = (
  candidate: IHumanBendSearchCandidate,
) => IHumanBendSearchScore;
