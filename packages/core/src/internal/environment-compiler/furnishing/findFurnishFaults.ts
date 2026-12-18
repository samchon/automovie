import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentTaken } from "../IEnvironmentTaken";
import { measureEnvironmentGap } from "../measureEnvironmentGap";
import { measureEnvironmentMargin } from "../measureEnvironmentMargin";
import type { IFurnishFault } from "./IFurnishFault";
import type { IFurnishFloor } from "./IFurnishFloor";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import { describeFurnishSpace } from "./describeFurnishSpace";
import { findFurnishMeetings } from "./findFurnishMeetings";

/**
 * What a piece meets: the walls, a flight, a floor that stays free or another
 * piece.
 *
 * @param placed The piece.
 * @param others The pieces that stand already.
 * @param floor The room's floor.
 */
export function findFurnishFaults(
  placed: IFurnishPlaced,
  others: readonly IFurnishPlaced[],
  floor: IFurnishFloor,
): IFurnishFault[] {
  const faults: IFurnishFault[] = [];
  const { name, area, free } = placed;
  keep("relation", `"${name}"`, area);
  for (const space of free)
    keep(
      `clear.${space.name}`,
      describeFurnishSpace(placed, space),
      space.area,
    );
  // The pieces of one area are judged together, by the deepest.
  const deepest: Map<string, number> = new Map();
  for (const { name: kept, area: part } of floor.kept)
    deepest.set(
      kept,
      Math.max(
        deepest.get(kept) ?? Number.NEGATIVE_INFINITY,
        -measureEnvironmentGap(area, part),
      ),
    );
  for (const [kept, depth] of deepest)
    if (depth > ENVIRONMENT_TOUCH)
      faults.push({
        part: "relation",
        value: depth,
        reason: `"${name}" enters the area "${kept}", which stays free, by ${depth} m`,
      });
  return [...faults, ...findFurnishMeetings(placed, others)];

  /** The box and the free floor stay inside the walls and off the flights. */
  function keep(
    part: string,
    label: string,
    own: IEnvironmentTaken["area"],
  ): void {
    const margin: number = measureEnvironmentMargin(own, floor.rings);
    if (margin < -ENVIRONMENT_TOUCH)
      faults.push({
        part,
        value: margin,
        reason:
          margin === Number.NEGATIVE_INFINITY
            ? `${label} lies outside the room`
            : `${label} reaches ${-margin} m into a wall`,
      });
    for (const flight of floor.taken) {
      const depth: number = -measureEnvironmentGap(own, flight.area);
      if (depth > ENVIRONMENT_TOUCH)
        faults.push({
          part,
          value: depth,
          reason: `${label} enters the flight "${flight.name}" by ${depth} m`,
        });
    }
  }
}
