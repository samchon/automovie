/** A curbside bay binds its geometry to both moving and fixed affordances. */
export interface ITransitBusDoorBay {
  z: number;
  leader: "frontDoor" | "rearDoor";
  follower: "frontDoorFollower" | "rearDoorFollower";
  aperture: "frontDoorway" | "rearDoorway";
  threshold: "frontThreshold" | "rearThreshold";
  rail: "frontGrabRail" | "rearGrabRail";
  railDirection: -1 | 1;
}
