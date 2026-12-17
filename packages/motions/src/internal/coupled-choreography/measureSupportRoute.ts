import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import type { IMotionLocomotion } from "../motion-compiler/composition/IMotionLocomotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { SUPPORT_WALK_DURATION } from "./SUPPORT_WALK_DURATION";
import { SUPPORT_WALK_SPEED } from "./SUPPORT_WALK_SPEED";
import { locomoteSupportWalk } from "./locomoteSupportWalk";
import { supportWalkCadence } from "./supportWalkCadence";

/** Measure the entry's straight route without placing it on a clock. */
export function measureSupportRoute(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportWalk>,
): IAutoMovieResult<IMotionLocomotion, IAutoMovieMotionError, null> {
  const duration: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "duration",
    context.params.duration ?? SUPPORT_WALK_DURATION,
    { kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "s" },
  );
  if (!duration.success) return duration;
  // Straight ahead of the entry root, on the floor the left sole stands on.
  const aheadFrame: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> = AutoMovieMotionHumanFrame.prepareAt(
    context,
    {
      target: {
        type: "offset",
        of: { type: "root" },
        transform: {
          position: { x: 0, y: 0, z: SUPPORT_WALK_SPEED * duration.value },
          rotation: IDENTITY,
        },
      },
    },
  )(0);
  if (!aheadFrame.success) return withContactWarnings(aheadFrame, duration);
  const ahead: IAutoMovieVector3 = aheadFrame.value.position;
  const floorFrame: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", site: "soleLeft" },
  })(0);
  if (!floorFrame.success)
    return withContactWarnings(floorFrame, duration, aheadFrame);
  const floor: number = floorFrame.value.position.y;
  const cadence = supportWalkCadence(context, duration.value);
  if (!cadence.success)
    return withContactWarnings(cadence, duration, aheadFrame, floorFrame);
  const route: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    ...cadence.value,
    mode: "walk",
    path: [{ x: ahead.x, y: floor, z: ahead.z }],
    speed: SUPPORT_WALK_SPEED,
    armSwing: 0,
  };
  return withContactWarnings(
    {
      success: true,
      value: locomoteSupportWalk(context, route),
    },
    duration,
    aheadFrame,
    floorFrame,
  );
}
