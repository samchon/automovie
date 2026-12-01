import { readHumanCarriedCouplingFit } from "./readHumanCarriedCouplingFit";

/*
 * The borne regions held by the bearer's left and right hands.
 */
export type HumanCarriedCouplingCoupleGrip = Parameters<typeof readHumanCarriedCouplingFit>[3];
