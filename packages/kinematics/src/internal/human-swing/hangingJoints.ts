import type {
  IAutoMovieJointPose,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IAerialInput } from "../human-aerial/IAerialInput";
import { barArms } from "../human-bar/barArms";
import { barGrips } from "../human-bar/barGrips";
import { barPosture } from "../human-bar/barPosture";
import { barRoot } from "../human-bar/barRoot";
import { barWindows } from "../human-bar/barWindows";
import { isBar } from "../human-bar/isBar";
import type { IRig } from "../performance/retainedRigs";

/**
 * The joints in which a performer hangs as an action opens.
 *
 * The clock of a swing depends on the shape of the body, and the arms of a hang
 * are fitted to the bar. Each earlier hang is therefore closed as its track
 * closes it, with the last posture and the same fit of the arms.
 *
 * @param previous The performer's earlier actions, in order of time.
 * @returns The joints, or undefined where an earlier hang has no closed posture.
 */
export function hangingJoints(
  previous: readonly IHumanAction[],
  rig: IRig,
  staged: readonly IAutoMovieJointPose[],
  station: IAerialInput["station"],
): readonly IAutoMovieJointPose[] | undefined {
  let joints: readonly IAutoMovieJointPose[] = staged;
  for (const action of previous) {
    const { row, barEntry } = action;
    if (row.overlay !== null || row.exitBase !== "hanging" || !barEntry) continue;
    const part = action.parts.find((item): item is Extract<IHumanAction.Part, { type: "support" }> => isBar(action, item));
    const last = part?.props.keys?.at(-1);
    if (!part || !last || !rig.skeleton || !rig.resolve) return undefined;
    const windows = barWindows(action, part);
    if (!windows.success) return undefined;
    const grips = barGrips(row.performer, windows.value.hands, rig, barEntry, station);
    const final = barPosture(rig, joints)(last);
    if (!grips.success || !final) return undefined;
    const root: Frame | undefined = barRoot(barEntry, final.bones, grips.value);
    const arms = barArms(rig, grips.value, rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [...joints] }), barEntry);
    const fitted = root && arms?.fit(root, final.pose, final.bones, row.action);
    if (!fitted?.success) return undefined;
    ({ joints } = fitted.value);
  }
  return joints;
}
