import type { IArchetypeBuilderParts } from "../model-assembly/IArchetypeBuilderParts";
import type { IPlacedArchetypeSolid } from "../physical-properties/IPlacedArchetypeSolid";

/** Each vehicle part is a closed solid, in the same order in both arrays. */
export interface ICarPlanParts extends IArchetypeBuilderParts {
  readonly solids: readonly IPlacedArchetypeSolid[];
}
