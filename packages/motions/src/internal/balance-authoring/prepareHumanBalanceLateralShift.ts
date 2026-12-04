import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanTrunk } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { placeHumanRoot } from "../../compose/internal/placeHumanRoot";
import { prepareAuthoredHumanBalanceMeasure } from "./prepareAuthoredHumanBalanceMeasure";

/**
 * Prepare a lateral weight shift over the standing entry's feet.
 *
 * The signed distance is in the performer's frame, positive to the left.
 * Check the static margin at the translated posture once. The centre's
 * straight path stays within the convex support when its endpoints do.
 *
 * @param context The standing entry and its body.
 * @param by The nonzero distance in metres.
 * @returns The heading and unsigned distance for a trunk lean.
 * @throws {AutoMovieMotionHumanRefusal} `base` for a nonstanding entry, or
 *   `parameter` on `by` for zero travel or a shifted centre outside the support.
 */
export function prepareHumanBalanceLateralShift(
  context: IAutoMovieMotionHumanActionContext,
  by: number,
): Required<Pick<IAutoMovieMotionHumanTrunk.ILean, "toward" | "shift">> {
  const shift: number = AutoMovieMotionHumanRefusal.Bound.above(
    "by",
    Math.abs(by),
    0,
    "m",
  );
  if (context.entry.base.kind !== "standing")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: context.entry.base.kind,
      feasible: { kind: "alternatives", values: ["standing on both feet"] },
      reason: "a planted weight shift requires both feet planted on the ground",
      fix: "establish a standing pose on both feet before shifting",
    });
  AutoMovieMotionHumanRefusal.Bound.least(
    "by",
    prepareAuthoredHumanBalanceMeasure(context)({
      posture: placeHumanRoot(context.entry.posture, {
        point: { x: by, y: 0, z: 0 },
        yaw: 0,
      }),
    }).margin,
    0,
    "m",
  );
  return {
    toward: { type: "heading", azimuth: by > 0 ? 90 : -90 },
    shift,
  };
}
