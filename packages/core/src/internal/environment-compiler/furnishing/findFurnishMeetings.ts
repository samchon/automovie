import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentTaken } from "../IEnvironmentTaken";
import { measureEnvironmentGap } from "../measureEnvironmentGap";
import type { IFurnishFault } from "./IFurnishFault";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import { describeFurnishSpace } from "./describeFurnishSpace";

/**
 * What a piece meets among others: their boxes and the floor they keep free, and
 * its own free floor that they enter.
 *
 * Boxes may touch and free spaces may share floor, as in
 * `overlapsFurnishingRect` and `reserveFurnishingClearances` of automovie
 * `aae68a6b2c` (`room-furnishing`), here for boxes at any heading and height.
 *
 * @param placed The piece.
 * @param others The pieces that stand already.
 */
export function findFurnishMeetings(
  placed: IFurnishPlaced,
  others: readonly IFurnishPlaced[],
): IFurnishFault[] {
  const faults: IFurnishFault[] = [];
  const { name, area, free } = placed;
  for (const other of others) {
    if (other.rests.includes(name) || placed.rests.includes(other.name))
      continue;
    const depth: number = Math.min(
      -measureEnvironmentGap(area, other.area),
      Math.min(placed.high, other.high) - Math.max(placed.low, other.low),
    );
    if (
      depth > ENVIRONMENT_TOUCH &&
      placed.under !== other.name &&
      other.under !== name
    )
      faults.push({
        part: "relation",
        value: depth,
        reason: `"${name}" meets "${other.name}" by ${depth} m`,
      });
    for (const space of other.free) enter("relation", placed, other, space);
    for (const space of free) enter(`clear.${space.name}`, other, placed, space);
  }
  return faults;

  function enter(
    part: string,
    piece: IFurnishPlaced,
    owner: IFurnishPlaced,
    space: IEnvironmentTaken,
  ): void {
    const depth: number = -measureEnvironmentGap(piece.area, space.area);
    if (depth > ENVIRONMENT_TOUCH)
      faults.push({
        part,
        value: depth,
        reason: `"${piece.name}" enters ${describeFurnishSpace(owner, space)} by ${depth} m`,
      });
  }
}
