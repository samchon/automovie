import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";

/** The pushes after a substep's push. */
export interface IPhysicalWorldBalanceDisturbanceSpan {
  pushes: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanPush[];
}
