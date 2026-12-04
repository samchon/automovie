import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";

/** Refuse entries that already stand, sit on a seat, hang or lean. */
export function requireFloorRiseEntry(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanBase.Kind {
  const kind: IAutoMovieMotionHumanBase.Kind = context.entry.base.kind;
  if (kind !== "standing" && kind !== "seated" && kind !== "hanging" && kind !== "leaning")
    return kind;
  throw new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "base",
    value: kind,
    feasible: {
      kind: "alternatives",
      values: ["lying", "kneeling", "crouched"],
    },
    reason: `getUp rises from the floor, and the body is ${kind} where it starts`,
    fix:
      kind === "seated"
        ? "rise from a seat with rise"
        : "lie down, kneel or crawl before it, or leave it out",
  });
}
