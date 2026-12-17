import type { VesselConstructionBuilder } from "./VesselConstructionBuilder";

/** Builder operation used to place an authored dish grip. */
export interface IVesselConstructionDishGripBuilder {
  affordance(
    contact: Parameters<VesselConstructionBuilder<"body">["affordance"]>[0],
  ): void;
}
