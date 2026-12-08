import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGesture,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { GESTURE_STROKE_HANDS } from "./GESTURE_STROKE_HANDS";
import type { GestureHands } from "./GestureHands";
import type { IAdmittedGesture } from "./IAdmittedGesture";
import type { IGestureStrokeRhythm } from "./IGestureStrokeRhythm";
import { BOW } from "./gesture-admit/BOW";
import { DEEPEST_BOW } from "./gesture-admit/DEEPEST_BOW";

/**
 * A gesture's admitted counts and the hands it moves: its stroke count (the
 * parameter or the kind's rhythm), its hold, its bow depth within
 * `DEEPEST_BOW`, a point's target, a fist pump's count and pump, and an aimed
 * digit's shape, then the sides its kind moves (`GESTURE_STROKE_HANDS`).
 *
 * @param p The gesture's parameters.
 * @param rhythm The kind's rhythm.
 * @param dominant The performer's dominant hand, the one hand that moves when
 * the author names none.
 * @returns The admitted counts and the moving sides.
 * @throws {AutoMovieMotionHumanRefusal} For a bad count, hold or depth, a point without a
 * target, a fist pump without its count or pump or with a drop not above 0,
 * or an aim without a shape.
 */
export function gestureAdmit(
  p: IAutoMovieMotionHumanGesture.IParams,
  rhythm: IGestureStrokeRhythm,
  dominant: AutoMovieHumanSide,
): IAdmittedGesture {
  const cycles: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "count",
    p.count ?? rhythm.cycles,
  );
  const hold: number = p.hold ?? 0;
  AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
  const depth: number = p.depth ?? BOW;
  if (p.kind === "bow")
    AutoMovieMotionHumanRefusal.Bound.within(
      "depth",
      depth,
      0,
      DEEPEST_BOW,
      "degrees",
      "minimum",
    );
  if (p.kind === "point" && p.target === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "target",
      value: undefined,
      reason: "Pointing needs a target",
      fix: "give the point gesture a target",
    });
  if (p.kind === "fistPump") {
    if (p.count === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "count",
        value: undefined,
        reason: "A fist pump has no measured count of its own",
        fix: "give the fistPump gesture a count of pumps",
      });
    if (p.pump === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "pump",
        value: undefined,
        reason: "A fist pump has no measured place or drop of its own",
        fix: "give the fistPump gesture a pump with its place and drop",
      });
    AutoMovieMotionHumanRefusal.Bound.above(
      "pump.drop",
      p.pump.drop,
      0,
      "arm lengths",
    );
  }
  if (p.aim !== undefined && p.shape === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "aim",
      value: p.aim,
      reason:
        "an aim points a digit of the hand's emblem shape, and no shape is given",
      fix: "give the gesture a shape whose digit is aimed, or leave out aim",
    });
  const sides: AutoMovieHumanSide[] = ((): AutoMovieHumanSide[] => {
    const which: GestureHands = GESTURE_STROKE_HANDS[p.kind];
    return which === "both"
      ? ["left", "right"]
      : which === "one"
        ? [p.hand ?? dominant]
        : [];
  })();
  return { cycles, hold, depth, sides };
}
