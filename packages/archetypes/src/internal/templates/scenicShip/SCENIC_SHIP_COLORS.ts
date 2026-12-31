import type { ScenicShipColored } from "./ScenicShipColored";

export const SCENIC_SHIP_COLORS: Readonly<Record<Exclude<ScenicShipColored, "hull">, string>> = {
  bottom: "#8b4e35",
  rail: "#beac8d",
  helm: "#695442",
  metal: "#3b3f45",
  spars: "#604331",
  sails: "#e5d5b7",
  house: "#d8dadd",
  window: "#557485",
  benches: "#ad7d4e",
  supports: "#715338",
  oar: "#b48a5a",
  blade: "#b48a5a",
  oarlock: "#4c5055",
};
