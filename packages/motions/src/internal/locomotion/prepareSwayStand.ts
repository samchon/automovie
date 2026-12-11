import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStandSettle } from "../foot-support/IHumanStandSettle";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { createHumanRangeRefusal } from "../human-refusal-diagnostics/createHumanRangeRefusal";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import type { IHumanMotionAbortProps } from "../human-refusal-diagnostics/IHumanMotionAbortProps";

/**
 * A sway's displacement from its two unit signals, signed side to side in the
 * acting side's frame, so a left action's sway mirrors a right one's.
 */
export function prepareSwayStand(
  context: IAutoMovieMotionHumanActionContext,
  stand: IHumanStandSettle,
  side: AutoMovieHumanSide,
): IAutoMovieResult<(across: number, along: number) => IAutoMovieVector3, IAutoMovieMotionError, null> {
  const amplitude: number = stand.sway * Math.SQRT2;
  // This amplitude is multiplied by every signed sway sample. An unbounded
  // or unordered displacement cannot make a root track.
  if (!Number.isFinite(amplitude))
    throw createHumanMotionAbort({
      structural: true,
      kind: "parameter",
      axis: "sway",
      value: stand.sway,
      reason: "the sway has no representable standing displacement",
      fix: "give a sway amplitude the stance can represent in metres",
    });
  if (stand.sway < 0)
    return createHumanRangeRefusal("sway", stand.sway, {
      kind: "range", minimum: 0, maximum: null, unit: "m",
    }, (finding: IHumanMotionAbortProps): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> =>
      humanValidationFailure(context, [finding]));
  const place: ReturnType<typeof prepareHumanFramePoint> =
    prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: stand.feet.yaw,
    });
  const aside: number = side === "left" ? -amplitude : amplitude;
  return { success: true, value: (across: number, along: number): IAutoMovieVector3 =>
    place({ x: aside * across, y: 0, z: amplitude * along }) };
}
