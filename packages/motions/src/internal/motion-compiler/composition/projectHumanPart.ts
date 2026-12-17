import type {
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPartSlot,
} from "@automovie/interface";

/** Preserve refusals and aliases. Only an explicit successful publication can drop events. */
export function projectHumanPart(
  part: IAutoMovieMotionHumanPartSlot,
  outcome: IAutoMovieMotionHumanAuthoring.IPartOutcome,
): IAutoMovieMotionHumanAuthoring.IPartOutcome {
  if (part.events === undefined) return outcome;
  if (!("success" in outcome)) return { ...outcome, events: [] };
  return outcome.success
    ? { ...outcome, value: { ...outcome.value, events: [] } }
    : outcome;
}
