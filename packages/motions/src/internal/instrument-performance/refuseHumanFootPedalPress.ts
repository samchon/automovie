import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Diagnose the first hold or ramp with an unusable window. */
export function refuseHumanFootPedalPress(
  index: number,
  value: number[],
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: `presses[${index}]`,
    value,
    reason: "pedal holds must leave room to press and release within the action",
    fix: "order disjoint attack and release ramps and choose a share from zero to one",
  });
}
