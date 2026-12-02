import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/*
 * Both feet planted on the ground for a share of an action.
 * Parameter start: Ratio of the duration the plants start at.
 * Parameter end: Ratio of the duration the plants end at.
 * Returns: The left foot's window, then the right foot's.
 */
export function humanBasePlants(
  start: number = 0,
  end: number = 1,
): IAutoMovieMotionHumanContactWindow[] {
  return (["leftFoot", "rightFoot"] as const).map(
    (part: "leftFoot" | "rightFoot"): IAutoMovieMotionHumanContactWindow => ({
      part,
      kind: "plant",
      start: start,
      end: end,
      support: { kind: "ground" },
    }),
  );
}
