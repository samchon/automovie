import type { ScenicShipSide } from "./ScenicShipSide";

export type ScenicShipAffordance =
  | "top" | "boarding" | "aftTop" | "helm" | "helmWheel" | "rudder" | "tiller"
  | `${"rower" | "oar" | "oarTip" | "oarSweep" | "oarDip" | "oarFeather"}-${ScenicShipSide}-${number}`
  | `${"head" | "clewPort" | "clewStarboard"}-${number}-${number}`;
