import type { CreateScenicContainerAffordance } from "./CreateScenicContainerAffordance";

import type { ScenicContainerConstructionBuilder } from "./ScenicContainerConstructionBuilder";

/**
 * Shape writers consume their contact IDs without exposing a fluent builder
 * result.
 */
export type ScenicContainerConstructionShapeWriter<Id extends CreateScenicContainerAffordance> = {
  [Method in "affordance" | "box" | "convex"]: (
    ...args: Parameters<ScenicContainerConstructionBuilder<Id>[Method]>
  ) => void;
};
