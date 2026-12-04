import type { Affordance } from "../createScenicContainer";

import type { Builder } from "./Builder";

/**
 * Shape writers consume their contact IDs without exposing a fluent builder
 * result.
 */
export type ShapeWriter<Id extends Affordance> = {
  [Method in "affordance" | "box" | "convex"]: (
    ...args: Parameters<Builder<Id>[Method]>
  ) => void;
};
