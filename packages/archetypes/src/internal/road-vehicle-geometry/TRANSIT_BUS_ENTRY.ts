import type { ITransitBusDoorBay } from "./ITransitBusDoorBay";

/** Front boarding bay ahead of the front axle. */
export const TRANSIT_BUS_ENTRY: Readonly<ITransitBusDoorBay> = {
  z: 5.05,
  leader: "frontDoor",
  follower: "frontDoorFollower",
  aperture: "frontDoorway",
  threshold: "frontThreshold",
  rail: "frontGrabRail",
  railDirection: -1,
};
