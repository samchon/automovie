import type { IHumanEyeConstructionParams } from "./IHumanEyeConstructionParams";

/** The seven independent measurements that determine the detached shell. */
export type IHumanEyeGlobeParams = Pick<
  IHumanEyeConstructionParams,
  | "globeDiameterMm"
  | "apexRecessionMm"
  | "equatorRecessionMm"
  | "posteriorRecessionMm"
  | "limbalWidthMm"
  | "visibleCapAdvanceMm"
  | "capBlendMm"
>;
