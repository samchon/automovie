/**
   * All slider pairs from negative to positive Z on the two sides.
   */
export const RAIL_CARRIAGE_DOORS = {
  far: [
    ["farDoor0", "farDoor0Follower"],
    ["farDoor1", "farDoor1Follower"],
    ["farDoor2", "farDoor2Follower"],
  ],
  platform: [
    ["rearDoor", "rearDoorFollower"],
    ["door", "doorFollower"],
    ["frontDoor", "frontDoorFollower"],
  ],
} as const;
