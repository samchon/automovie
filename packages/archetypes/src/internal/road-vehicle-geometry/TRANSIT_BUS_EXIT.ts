import type { ITransitBusDoorBay } from "./ITransitBusDoorBay";

/** Rear exit bay between the two axles. */
export const TRANSIT_BUS_EXIT: Readonly<ITransitBusDoorBay> = {
  z: -1.35,
  leader: "rearDoor",
  follower: "rearDoorFollower",
  aperture: "rearDoorway",
  threshold: "rearThreshold",
  rail: "rearGrabRail",
  railDirection: 1,
};
