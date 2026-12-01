import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/*
 * Both feet planted on the ground for a share of an action.
 * Parameter from: Share of the duration the plants start at.
 * Parameter to: Share of the duration the plants end at.
 * Returns: The left foot's window, then the right foot's.
 */
export function humanBasePlants(
  from: number = 0,
  to: number = 1,
): IAutoMovieMotionHumanContactWindow[] {
  return (["leftFoot", "rightFoot"] as const).map(
    (part: "leftFoot" | "rightFoot"): IAutoMovieMotionHumanContactWindow => ({
      part,
      kind: "plant",
      from,
      to,
      support: { kind: "ground" },
    }),
  );
}
