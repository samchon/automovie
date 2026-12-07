import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";

/** A stated push and the substep it is first read on. */
export interface IPhysicalWorldBalanceDisturbancePush {
  tick: number;
  push: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanPush;
}
