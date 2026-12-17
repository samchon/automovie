import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * How a cane or crutch station's duration divides among its four phases.
 *
 * A novice stands on both feet for 0.15 of the station before stepping, an elite
 * not at all. The aid lands a third of the way in, and the two steps share the
 * rest evenly. All are provisional.
 */
export const AID_STEP_SHARES: Readonly<
  Record<
    "settle" | "swing" | "step" | "trail",
    IAutoMovieMotionHumanVariation.IRange
  >
> = {
  settle: range("aidWalk.settle", 0.15, 0),
  swing: range("aidWalk.swing", 1 / 3 - 0.15, 1 / 3),
  step: range("aidWalk.step", 0.575 - 1 / 3, 0.5 - 1 / 3),
  trail: range("aidWalk.trail", 0.425, 0.5),
};

/** A share of the station at a novice's and at an elite's skill. */
function range(
  key: string,
  novice: number,
  elite: number,
): IAutoMovieMotionHumanVariation.IRange {
  return {
    key,
    novice,
    elite,
    unit: "",
    axis: "sequencing",
    source: {
      type: "provisional",
      missing:
        "the delay between a hand-held aid and the opposite step, in seconds or as a share of the station, by skill",
    },
  };
}
