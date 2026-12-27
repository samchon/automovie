import type { CarDimension } from "./CarDimension";
import type { ICarTraits } from "./ICarTraits";

/** The sizes of the parts that a body has beside those of every car. */
export function listCarSizes(
  { rows, rear, parted, sliding, passes }: ICarTraits,
): readonly CarDimension[] {
  return [
    ...(sliding
      ? (["sideStep", "sideDoorWidth", "sideDoorHeight"] as const)
      : (["floorHeight"] as const)),
    ...(rear === "bed"
      ? (["bedLength", "bedWidth", "bedDepth", "bedFloor"] as const)
      : (["beltHeight"] as const)),
    ...(rear === "room" ? (["cargoFloor", "loadLength"] as const) : []),
    ...(parted ? [] : (["bootSwing", "pillarSeat"] as const)),
    // A single row before a partition has doors as long as its cab.
    ...(rows === 2 || !parted ? (["frontDoor"] as const) : []),
    ...(rows === 1
      ? []
      : parted
        ? (["rowPitch"] as const)
        : (["rearDoorAxle", "rearSeatPillar"] as const)),
    ...(passes ? (["rearDoorCut", "rearWindowTravel"] as const) : []),
  ];
}
