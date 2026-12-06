import type { IAutoMoviePlanPhysicalContactTargets } from "@automovie/interface";

export type IPhysicalContactTargetBonesContactChains = Pick<
  IAutoMoviePlanPhysicalContactTargets.IInput,
  "bindings" | "pointBounds"
>;
