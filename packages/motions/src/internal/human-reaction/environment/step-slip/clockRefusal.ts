import {
  AutoMovieMotionHumanRefusal,
} from "../../../../law/AutoMovieMotionHumanRefusal";

export function clockRefusal(reason: string, value: number): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "end",
    value,
    reason,
    fix: "give the slip a finite action clock and place a continuation directly after its predecessor",
  });
}
