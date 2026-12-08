import type { IAutoMovieMotionHumanLogRoll } from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";
import type { IRawInput } from "./IRawInput";

/**
 * The authored destination as one tagged variant: saved vocabulary
 * parameters carry the count or the place without the tag.
 */
export function admit(input: IRawInput): IAutoMovieMotionHumanLogRoll {
  const { type, halfTurns, to, ...base }: IRawInput = input;
  if (
    halfTurns !== undefined &&
    to === undefined &&
    (type === undefined || type === "halfTurns")
  )
    return { ...base, type: "halfTurns", halfTurns };
  if (
    to !== undefined &&
    halfTurns === undefined &&
    (type === undefined || type === "to")
  )
    return { ...base, type: "to", to };
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "halfTurns",
    value: halfTurns ?? "none",
    reason:
      halfTurns !== undefined && to !== undefined
        ? "a log roll names both a count of half turns and a place"
        : halfTurns === undefined && to === undefined
          ? "a log roll names neither a count of half turns and a place"
          : "the log roll's type disagrees with its destination",
    fix: "give either the half turns or the place and use its matching type",
  });
}
