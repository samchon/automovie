import type { IAutoMovieMotionHumanMeeting } from "@automovie/interface";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";


/** Require the role's authored mesh key. */
export function requireHumanMeetingMeshKey(
  props: Pick<IAutoMovieMotionHumanMeeting.IMesh, "pose">,
  role: string,
): IAutoMovieMotionHumanMeeting.IMeshKey {
  const found: IAutoMovieMotionHumanMeeting.IMeshKey | undefined =
    Object.hasOwn(props.pose, role) ? props.pose[role] : undefined;
  if (found === undefined)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: `pose.${role}`,
      value: Object.keys(props.pose),
      feasible: { kind: "alternatives", values: Object.keys(props.pose) },
      reason: `the key pose has no body for the role "${role}"`,
      fix: "give the key pose one body for each role",
    });
  return found;
}
