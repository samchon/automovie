import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";

/** The pushes after a substep's push. */
export interface IPhysicalWorldBalanceDisturbanceSpan {
  pushes: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanPush[];
}
