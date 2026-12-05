import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Refuse a formation path parameter. */
export function refuse(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}
