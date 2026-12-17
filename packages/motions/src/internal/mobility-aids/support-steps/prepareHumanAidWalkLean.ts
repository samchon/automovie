import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { prepareHumanMountRiderHold } from "../../rider-placement/mount-transfers/prepareHumanMountRiderHold";
import type { IInterval } from "../../trunk-pose/IInterval";
import { prepareHumanTrunkPoseHingeRanges } from "../../trunk-pose/prepareHumanTrunkPoseHingeRanges";
import { prepareHumanTrunkPoseIncline } from "../../trunk-pose/prepareHumanTrunkPoseIncline";
import type { IHumanAidWalkGripStation } from "./IHumanAidWalkGripStation";
import { prepareHumanAidWalkGripTarget } from "./prepareHumanAidWalkGripTarget";

/**
 * Estimate a common forward inclination from the centred grip at each
 * station. The hip arc only proposes the angle. Apply it above the pelvis
 * to preserve the solved footwork, then fit the actual grip again.
 */
export function prepareHumanAidWalkLean(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  subject: string,
  handle: IAutoMovieAffordance,
  stations: readonly IHumanAidWalkGripStation[],
): ((
  base: IAutoMovieMotionHumanPosture,
  weight: number,
) => IAutoMovieMotionHumanPosture) | undefined {
  const target = prepareHumanAidWalkGripTarget(
    handle,
    0,
    0,
    prepareOffset(body, side, "palm")(),
    side,
  );
  const hold = prepareHumanMountRiderHold(body, side);
  const ranges = prepareHumanTrunkPoseHingeRanges(
    body,
    [side],
    subject,
    () => handle.id,
  );
  let common: IInterval[] = [[0, Infinity]];
  for (const { body: base, frame } of stations) {
    const { arm } = hold(base, target(frame), 1, {});
    if (arm.rotation === undefined) return undefined;
    const possible = ranges(base)([
      { side, point: arm.point, rotation: arm.rotation },
    ]);
    if (!possible.success) return undefined;
    // A periodic reach arc can cover both ends of the hinge range. A
    // later station may be reachable only on the second arc.
    const shared: IInterval[] = [];
    for (const [low, high] of common)
      for (const [from, to] of possible.value) {
        const start = Math.max(low, from);
        const end = Math.min(high, to);
        if (start <= end) shared.push([start, end]);
      }
    if (shared.length === 0) return undefined;
    common = shared;
  }
  const low = common[0]![0];
  if (low === 0) return undefined;
  const incline = prepareHumanTrunkPoseIncline();
  return (base, weight) => ({
    ...base,
    joints: incline(base.joints, weight * low, 0).joints,
  });
}
