import type { MobilityAidConstructionBuilder } from "./MobilityAidConstructionBuilder";

/** Builder operation used to place a mobility aid's tip contact. */
export interface IMobilityAidConstructionTipBuilder {
  affordance(
    contact: Parameters<MobilityAidConstructionBuilder<"tip">["affordance"]>[0],
  ): void;
}
