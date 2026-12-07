import { isHingedSwivelLegal } from "../kinematics/hinged-swivel/isHingedSwivelLegal";
import type { IHingedSwivelScore } from "../kinematics/hinged-swivel/IHingedSwivelScore";
import { readExactHingedSwivelDeviation } from "../kinematics/hinged-swivel/readExactHingedSwivelDeviation";
import { ILLEGAL_SWIVEL_PROPOSAL } from "./ILLEGAL_SWIVEL_PROPOSAL";

/**
 * The value a parabola is fitted through at a candidate.
 */
export function swivelProposal(candidate: IHingedSwivelScore): number {
  return isHingedSwivelLegal(candidate)
    ? readExactHingedSwivelDeviation(candidate)
    : ILLEGAL_SWIVEL_PROPOSAL + candidate.overshoot;
}
