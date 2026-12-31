import type { ICarTraits } from "./ICarTraits";

/** Mirrored site/control pairs across X for the car's traits and cockpit option. */
export function carSidePairs(
  body: ICarTraits,
  equipped: boolean,
): readonly (readonly [string, string])[] {
  const fittings = [
    "Door",
    "DoorRelease",
    "DoorGrip",
    "Window",
    "WindowMouth",
    "Aperture",
    ...(equipped
      ? [
          "InteriorDoorLatch",
          "SeatbeltAnchor",
          "SeatbeltLowerAnchor",
          "SeatbeltTongue",
          "SeatbeltBuckle",
          "SeatbeltRelease",
        ]
      : []),
  ];
  return [
    ["driverSeat", "passengerSeat"],
    ...(equipped ? [["driverSideMirror", "passengerSideMirror"] as const] : []),
    ...fittings.flatMap((name) => [
      [`driver${name}`, `passenger${name}`] as const,
      ...(body.rows === 2 ? [[`rearLeft${name}`, `rearRight${name}`] as const] : []),
    ]),
    ...(body.rows === 2 ? [["rearLeftSillEdge", "rearRightSillEdge"] as const] : []),
    ...(body.rear === "room"
      ? ["Door", "DoorGrip", "DoorRelease"].map((name) => [`cargoLeft${name}`, `cargoRight${name}`] as const)
      : []),
    ["indicatorLeft", "indicatorRight"],
    ["frontLeftSpin", "frontRightSpin"],
    ["rearLeftSpin", "rearRightSpin"],
    ["frontLeftWheel", "frontRightWheel"],
    ["frontLeftSuspension", "frontRightSuspension"],
    ["rearLeftSuspension", "rearRightSuspension"],
  ];
}
