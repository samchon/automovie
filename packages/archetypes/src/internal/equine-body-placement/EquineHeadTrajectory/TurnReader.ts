import * as EquineHeadReach from "../EquineHeadReach";

/** One admitted neck and head trajectory by its normalized share. */
export type TurnReader = (share: number) => EquineHeadReach.ITurn;
