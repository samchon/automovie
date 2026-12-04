import type { IHumanBendSearchCandidate } from "../bend-search/IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "../bend-search/IHumanBendSearchScore";

/** Score one elbow candidate for its prepared swivel sweep. */
export type IHumanBendSideRank = (
  candidate: IHumanBendSearchCandidate,
) => IHumanBendSearchScore;
