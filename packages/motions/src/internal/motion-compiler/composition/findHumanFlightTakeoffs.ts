import type { IAutoMovieMotionHumanComposition } from "@automovie/interface";

import { findHumanSlotTakeoff } from "./findHumanSlotTakeoff";

/**
 * Pair each flight of a composition with the takeoff it is layered over.
 *
 * A place's slot 0 is the base, the next slots the stages in order, then one
 * slot per part. A flight part whose `over` names the slot of a takeoff leaves
 * the ground with that takeoff's release, so its timing and its playback read
 * the same push.
 *
 * @param program The composition.
 * @returns The takeoff's operand index by the flight's operand index.
 */
export function findHumanFlightTakeoffs(
  program: Pick<IAutoMovieMotionHumanComposition<string, string>, "base" | "stages" | "parts">,
): ReadonlyMap<number, number> {
  const paired: Map<number, number> = new Map();
  for (const part of program.parts) {
    if (part.type !== "input" || part.operation !== "flight" || part.over === undefined)
      continue;
    for (const slot of part.over) {
      const under: number | undefined = findHumanSlotTakeoff(program, slot);
      if (under !== undefined) {
        paired.set(part.index, under);
        break;
      }
    }
  }
  return paired;
}
