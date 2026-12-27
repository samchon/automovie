import type { ICarBuild } from "./ICarBuild";
import type { ICarTraits } from "./ICarTraits";

/**
 * How far the car goes on behind its rear panel: the tail lamps' lenses, and a load
 * room's door handles with their mounts. The car's length ends there.
 */
export function reachCarRear(
  rear: ICarTraits["rear"],
  build: ICarBuild,
): number {
  const { cargoHandle, door, lamps } = build;
  return rear === "room"
    ? Math.max(lamps.proud, cargoHandle.depth, cargoHandle.standoff + door.rod)
    : lamps.proud;
}
