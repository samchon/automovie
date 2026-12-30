/** Helicopter controls and contacts that exchange sides or change sense across the cabin. */
export const HELICOPTER_SIDES = {
  opposed: [
    "cyclicRoll", "leftPedal", "rightPedal",
  ],
  pairs: [
    ...[
      ...["Front", "Rear"].flatMap((row) =>
        ["Door", "DoorGrip", "DoorPull", "DoorRelease", "SillEdge", "Seat"].map(
          (name) => `${row}${name}`,
        ),
      ),
      "CyclicGrip", "Collective", "CollectiveGrip", "Pedal",
    ].map((name) => [`left${name}`, `right${name}`] as const),
    ["leftSeatLeftPedal", "rightSeatRightPedal"],
    ["leftSeatRightPedal", "rightSeatLeftPedal"],
  ],
} as const;
