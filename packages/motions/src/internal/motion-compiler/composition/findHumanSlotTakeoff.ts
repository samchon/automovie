import type {
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanStage,
} from "@automovie/interface";

/**
 * The operand index of the takeoff a composition slot holds, if it holds one.
 *
 * Slot 0 is the base, the next slots the stages in order, then one slot per
 * part.
 *
 * @param program The composition.
 * @param slot The slot.
 * @returns The takeoff's operand index, or none.
 */
export function findHumanSlotTakeoff(
  program: Pick<IAutoMovieMotionHumanComposition<string, string>, "base" | "stages" | "parts">,
  slot: number,
): number | undefined {
  const stages: number = program.stages?.length ?? 0;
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
