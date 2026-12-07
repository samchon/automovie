import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Resolve an authored share or named event to seconds from the action start.
 */
export function prepareReadHumanTime(
  motion: Pick<IAutoMovieMotionHumanPrepared, "events" | "end">,
): (instant: number | string) => number {
  return (instant: number | string): number => {
    if (typeof instant === "number") return instant * motion.end;
    const event: IAutoMovieMotionEvent | undefined = motion.events.find(
      (each: IAutoMovieMotionEvent): boolean => each.name === instant,
    );
    if (event === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "cut",
        axis: "event",
        value: instant,
        feasible: {
          kind: "alternatives",
          values: motion.events.map(
            (each: IAutoMovieMotionEvent): string => each.name,
          ),
        },
        reason: `the action publishes no event named ${instant}`,
        fix: "name one of the action's events, or give the instant as a share from 0 to 1",
      });
    return event.time;
  };
}
