import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";

/** One admitted neck and head trajectory by its normalized share. */
export type EquineHeadTrajectoryTurnReader = (
  share: number,
) => IEquineHeadReachTurn;
