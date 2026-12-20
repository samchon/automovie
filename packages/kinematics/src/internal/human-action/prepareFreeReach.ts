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
    const solved = target.value.fitted;
    const result = fit(actor.root, solved?.pose ?? pose, solved?.bones ?? actor.bones, target.value, action);
    return result.success ? result.value.pose : undefined;
  }
  const entry = base({ filmSecond: start });
  const exit = release === end ? entry : base({ filmSecond: end, side: "left" });
  if (!entry || !exit) return;
  const first = boundary({ filmSecond: arrival });
  if (!first) return;
  const side = limb === "leftArm" ? "left" : "right";
  const unwind = track.held !== undefined;
  const enter = prepareArmPath(side, resolve, start, arrival, entry.motion?.pose, first, undefined, unwind, freeArm.collar, freeArm.thumb);
  const spans = [enter];
  const stages = freeArm.stages ?? [{ start: arrival, end: release }];
  let pose = first;
  for (const [index, stage] of stages.entries()) {
    const next = stages[index + 1];
    const until = next?.start ?? end;
    if (stage.end === until) continue;
    const last = stage.start === stage.end ? pose : boundary({ filmSecond: stage.end, side: "left" });
    const to = next ? boundary({ filmSecond: until }) : exit.motion?.pose;
    // Preserve the requested path and its diagnostic for any inadmissible key.
    if (!last || (next && !to)) return;
    spans.push(prepareArmPath(side, resolve, stage.end, until, last, to, undefined, unwind, freeArm.collar, freeArm.thumb));
    if (to) pose = to;
  }
  const read = (time: number) => spans.find((span) =>
    (span.start < time || span.start === start) && (time < span.end || (release < end && span.end === end)));
  return Object.assign(read, { spans: freeArm.fixed ? spans : undefined });
}
