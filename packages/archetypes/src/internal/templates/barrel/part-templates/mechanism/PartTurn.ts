import type { IStandingBodies } from "../IStandingBodies";

/** A mounting orientation stated as directions, a quaternion or a sequence of turns. */
export type PartTurn = IStandingBodies.Turn | IStandingBodies.ITurns | IStandingBodies.IFacing;
