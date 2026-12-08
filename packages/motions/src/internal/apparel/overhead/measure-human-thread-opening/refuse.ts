import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/** Report an unavailable opening at the supplied material pose. */
export function refuse(value: number | null, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "opening",
    value,
    reason,
    fix: "supply one open material boundary cycle at the threading key",
  });
}
