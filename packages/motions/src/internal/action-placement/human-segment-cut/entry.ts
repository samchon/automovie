import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareReadHumanTime } from "../../frame-composition/prepareReadHumanTime";
import { matches } from "./matches";

/** The target's entry in local seconds, at its earliest matching phase event. */
export function entry(
  motion: Pick<IAutoMovieMotionHumanPrepared, "events" | "end">,
  cut: IAutoMovieMotionHumanInterruptRow,
): number {
  const marker: string | undefined =
    cut.kind === "phase" ? cut.marker : undefined;
  if (marker === undefined) return prepareReadHumanTime(motion)(cut.entry);
  let first: IAutoMovieMotionEvent | undefined;
  for (const event of motion.events)
    if (
      matches(event.name, marker) &&
      (first === undefined || event.time < first.time)
    )
      first = event;
  if (first === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "cut",
      axis: "event",
      value: marker,
      feasible: {
        kind: "alternatives",
        values: motion.events.map(({ name }: IAutoMovieMotionEvent): string => name),
      },
      reason: `the target action publishes no phase marker ${marker}`,
      fix: "use a marker published by both actions",
    });
  return first.time;
}
