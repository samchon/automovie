import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";

/**
 * A bound as the scheduled instants name theirs: the event of the action or
 * cue it names, this action's when it names none.
 * Parameter bound: The bound.
 * Parameter own: This action's id (`IAutoMovieMotionHumanSegment.id`).
 * Returns: The scheduled instant the performance resolves.
 */
export function instant(
  bound: IAutoMovieMotionHumanBalance.IBound,
  own: string,
): AutoMovieMotionHumanScheduledInstant {
  return {
    of: bound.of ?? own,
    event: bound.event,
    ...(bound.index === undefined ? {} : { index: bound.index }),
    ...(bound.offset === undefined ? {} : { offset: bound.offset }),
  };
}
