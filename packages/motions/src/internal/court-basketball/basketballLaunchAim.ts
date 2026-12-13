import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanCustody,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { IDENTITY } from "../reference-frames/IDENTITY";

/** Build a zero-scatter target or elevation aim for a basketball release. */
export function basketballLaunchAim(
  at: IAutoMovieVector3,
  flightDuration: number | undefined,
  elevation: number | undefined,
  defaultElevation: number,
): IAutoMovieResult<
  IAutoMovieMotionHumanCustody.IAim,
  IAutoMovieMotionError,
  null
> {
  const target = {
    type: "world" as const,
    transform: { position: at, rotation: IDENTITY },
  };
  if (flightDuration !== undefined) {
    const valid: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange("flightDuration", flightDuration, {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "s",
      });
    if (!valid.success) return valid;
    return {
      success: true,
      value: {
        type: "target",
        target,
        duration: valid.value,
        tolerance: 0,
      },
    };
  }
  const angle: number = elevation ?? defaultElevation;
  const valid: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange("elevation", angle, {
      kind: "range",
      minimum: 0,
      maximum: 90,
      open: "both",
      unit: "deg",
    });
  if (!valid.success) return valid;
  return {
    success: true,
    value: {
      type: "angle",
      target,
      elevation: valid.value,
      tolerance: 0,
    },
  };
}
