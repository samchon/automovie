import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose as Joint,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IAerialInput } from "../human-aerial/IAerialInput";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { barGrips } from "./barGrips";
import { barPosture } from "./barPosture";
import { barRoot } from "./barRoot";
import { barWindows } from "./barWindows";
import { isBar } from "./isBar";

// The following fall is timed before track publication. Its origin needs
// only the final keyed chord and the same measured sockets as playback.
export function barExit(
  action: IHumanAction,
  rig: IRig,
  root: Frame,
  joints: readonly Joint[],
  station?: IAerialInput["station"],
): Result<Frame, Finding, null> {
  const { row } = action;
  const part = action.parts.find((p): p is Support => isBar(action, p));
  const last = part?.props.keys?.at(-1);
  if (
    !part ||
    !last ||
    !rig.resolve ||
    !rig.skeleton ||
    row.exitBase !== "hanging"
  )
    return motionFailure("motion.bar", "reference", row.action, "a measured final hang",
      "The following action needs a keyed hanging exit.");
  const windows = barWindows(action, part);
  if (!windows.success) return windows;
  const { release, end, hands, times } = windows.value;
  if (
    release !== end ||
    row.interval.end !== end ||
    times.get(last.time) !== end
  )
    return motionFailure("motion.bar", "timing", row.action, "a final key on the uncut hang",
      "The terminal posture does not coincide with the handoff.");
  const grips = barGrips(row.performer, hands, rig, root, station);
  if (!grips.success) return grips;
  const final = barPosture(rig, joints)(last);
  const frame = final && barRoot(root, final.bones, grips.value);
  return frame
    ? { success: true, value: frame }
    : motionFailure(
        "motion.bar",
        "reach",
        last.time,
        "an upright hanging posture within reach",
        "The final posture cannot span both stations.",
      );
}

type Support = Extract<IHumanAction.Part, { type: "support" }>;
