import type {
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanStage,
} from "@automovie/interface";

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
  const stages: number = program.stages?.length ?? 0;
  const paired: Map<number, number> = new Map();
  for (const part of program.parts) {
    if (part.type !== "input" || part.operation !== "flight" || part.over === undefined)
      continue;
    for (const slot of part.over) {
      const under: number | undefined = takeoff(slot);
      if (under !== undefined) {
        paired.set(part.index, under);
        break;
      }
    }
  }
  return paired;

  /** The operand index of the takeoff a slot holds, if it holds one. */
  function takeoff(slot: number): number | undefined {
    if (slot > 0 && slot <= stages) {
      const stage: IAutoMovieMotionHumanStage = program.stages![slot - 1]!;
      return stage.operation === "flightTakeoff" ? stage.index : undefined;
    }
    const held: (typeof program.parts)[number] | IAutoMovieMotionHumanComposition<string, string>["base"] | undefined =
      slot === 0 ? program.base : program.parts[slot - 1 - stages];
    return held?.type === "input" && held.operation === "flightTakeoff"
      ? held.index
      : undefined;
  }
}
