import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/AutoMovieCorePhysicalBalanceTypes";

/** A stated push and the substep it is first read on. */
export interface IPhysicalWorldBalanceDisturbancePush {
  tick: number;
  push: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanPush;
}
