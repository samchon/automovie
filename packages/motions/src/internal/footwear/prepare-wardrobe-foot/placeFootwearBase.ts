import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/** Place the support and foot path before fitting the hand and its custody. */
export function placeFootwearBase(
  base: IAutoMovieMotionHumanActionPlan,
  end: number,
  write: (time: number) => number,
  read: (time: number) => number,
): IAutoMovieMotionHumanActionPlan {
  const still =
    base.legsStill === undefined
      ? undefined
      : {
          start: write(base.legsStill.start),
          end: write(base.legsStill.end),
          posture: base.posture(base.legsStill.start),
        };
  return {
    ...base,
    end,
    events: base.events.map((key) => ({ ...key, time: write(key.time) })),
    ...(still === undefined
      ? {}
      : { legsStill: { start: still.start, end: still.end } }),
    // The seat and opposite sole keep the same full-action support windows.
    posture: (time, projection, evaluation) =>
      still !== undefined && still.start <= time && time < still.end
        ? still.posture
        : base.posture(read(time), projection, evaluation),
  };
}
