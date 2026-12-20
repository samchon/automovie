import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IRig } from "../performance/retainedRigs";
import { prepareArmPath } from "./prepareArmPath";
import type { prepareLimbFit } from "./prepareLimbFit";

/** A straight resting arm has no unique elbow plane. Leave it in joint space. */
export function prepareFreeReach(
  track: IGoalTrack,
  rig: IRig,
  fit: NonNullable<ReturnType<typeof prepareLimbFit>>,
) {
  const { freeArm, start, end, limb, action } = track;
  const { skeleton, resolve } = rig;
  if (!freeArm || !rig.human || !skeleton || !resolve || (limb !== "leftArm" && limb !== "rightArm")) return;
  const { arrival, release, base } = freeArm;
  const skeletonId = skeleton.id;
  function boundary(instant: Reader.IInstant) {
    const actor = base(instant);
    if (!actor?.bones) return;
    const target = track.at(instant, actor);
    if (!target.success || !target.value) return;
    const pose = actor.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] };
    const result = fit(actor.root, pose, actor.bones, target.value, action);
    return result.success ? result.value.pose : undefined;
  }
  const entry = base({ filmSecond: start });
  const exit = base({ filmSecond: end, side: "left" });
  if (!entry || !exit) return;
  const first = boundary({ filmSecond: arrival });
  const last = arrival === release ? first : boundary({ filmSecond: release, side: "left" });
  // Preserve the original requested path and its diagnostic for an unavailable goal.
  if (!first || !last) return;
  const side = limb === "leftArm" ? "left" : "right";
  const enter = prepareArmPath(side, resolve, start, arrival, entry.motion?.pose, first);
  const leave = prepareArmPath(side, resolve, release, end, last, exit.motion?.pose);
  const read = (time: number) => time < arrival ? enter : time > release ? leave : undefined;
  return Object.assign(read, { spans: freeArm.fixed ? [enter, leave] : undefined });
}
