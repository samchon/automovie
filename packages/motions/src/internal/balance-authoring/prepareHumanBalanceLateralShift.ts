import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { placeHumanRoot } from "../body-placement/placeHumanRoot";
import { prepareAuthoredHumanBalanceMeasure } from "./prepareAuthoredHumanBalanceMeasure";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Prepare a lateral weight shift over the standing entry's feet.
 *
 * @throws {Error} `base` for a nonstanding entry, or
 *   `parameter` on `by` for zero travel or a shifted centre outside the support.
 */
export function prepareHumanBalanceLateralShift(
  context: IAutoMovieMotionHumanActionContext,
  by: number,
): Required<Pick<IAutoMovieMotionHumanTrunk.ILean, "toward" | "shift">> {
  const shift: number = HumanMotionBound.above(
    "by",
    Math.abs(by),
    0,
    "m",
  );
  if (context.entry.base.kind !== "standing")
    throw createHumanMotionAbort({
      kind: "base",
      axis: "base",
      value: context.entry.base.kind,
      feasible: { kind: "alternatives", values: ["standing on both feet"] },
      reason: "a planted weight shift requires both feet planted on the ground",
      fix: "establish a standing pose on both feet before shifting",
    });
  HumanMotionBound.least(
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
