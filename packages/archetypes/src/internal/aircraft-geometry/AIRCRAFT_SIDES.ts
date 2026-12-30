/** Aircraft controls and contacts that exchange sides or change sense across the cabin. */
export const AIRCRAFT_SIDES = {
  pairs: [
    ...["Door", "DoorGrip", "DoorPull", "DoorRelease", "SillEdge", "Seat", "Flap", "Aileron", "Wheel",
      "Column", "Yoke", "Pedal"].map((name) => [`left${name}`, `right${name}`] as const),
    ["leftSeatLeftPedal", "rightSeatRightPedal"],
    ["leftSeatRightPedal", "rightSeatLeftPedal"],
    ["leftYokeLeftGrip", "rightYokeRightGrip"],
    ["leftYokeRightGrip", "rightYokeLeftGrip"],
  ],
  opposed: [
    "propeller", "leftAileron", "rightAileron", "rudder", "noseSteer",
    "leftYoke", "rightYoke", "leftPedal", "rightPedal",
  ],
} as const;
