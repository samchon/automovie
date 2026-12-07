import type { IAutoMovieMotionEvent } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Reuse a named phase event only when it records this exact transfer. */
export function transferEvent(
  events: readonly IAutoMovieMotionEvent[],
  name: "taken" | "released",
  time: number,
): readonly IAutoMovieMotionEvent[] {
  const event: IAutoMovieMotionEvent | undefined = events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === name,
  );
  if (event === undefined) return [{ name, time }];
  if (Math.abs(event.time - time) > 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "time",
      value: time,
      reason: `the "${name}" event is at ${event.time} s and custody changes at ${time} s`,
      fix: "align the event and the transfer instant",
    });
  return [];
}
