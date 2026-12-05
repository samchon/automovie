import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * The feet's plant windows to a share of the action.
 *
 * @param end The share the feet stay planted to.
 * @returns Both feet's plant windows.
 */
export function createReactionFootPlants(end: number): IAutoMovieMotionHumanContactWindow[] {
  return FEET.map(
    (
      part: IAutoMovieMotionHumanContactWindow["part"],
    ): IAutoMovieMotionHumanContactWindow => ({
      part,
      kind: "plant",
      start: 0,
      end,
      support: { kind: "ground" },
    }),
  );
}

/**
 * The two feet's contact parts.
 */
const FEET: readonly IAutoMovieMotionHumanContactWindow["part"][] = [
  "leftFoot",
  "rightFoot",
];
