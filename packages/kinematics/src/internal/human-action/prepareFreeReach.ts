import type { IAutoMoviePerformanceReader as Reader, IAutoMoviePose } from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IRig } from "../performance/retainedRigs";
import { prepareArmPath } from "./prepareArmPath";
import type { prepareLimbFit } from "./prepareLimbFit";

/**
 * State where a free arm would be on its way to and from its contacts.
 *
 * A straight resting arm has no elbow plane to follow a hand by, so the way is
 * the shortest one in its own joints. The whole body bends it where it needs to.
 * Paired wrists near a clasp keep their shared path for the half beside it.
 */
export function prepareFreeReach(
  track: IGoalTrack,
  rig: IRig,
  fit: NonNullable<ReturnType<typeof prepareLimbFit>>,
  guard?: IGoalTrack,
) {
  const { freeArm, start, end, limb, action } = track;
  const { skeleton, resolve } = rig;
  if (!freeArm || !rig.human || !skeleton || !resolve || (limb !== "leftArm" && limb !== "rightArm")) return;
  const { base, clasp } = freeArm;
  function boundary(instant: Reader.IInstant, source: IGoalTrack = track): IAutoMoviePose | undefined {
    const actor = (source.freeArm?.base ?? base)(instant);
    if (!actor?.bones) return;
    const target = source.at(instant, actor);
    if (!target.success || !target.value) return;
    const solved = target.value.fitted;
    const result = fit(actor.root, solved?.pose ?? actor.motion?.pose ?? { skeleton: skeleton!.id, root: null, joints: [] },
      solved?.bones ?? actor.bones, target.value, action);
    return result.success ? result.value.pose : undefined;
  }
  const arrival: number = clasp ? (start + freeArm.arrival) / 2 : freeArm.arrival;
  const release: number = clasp ? (freeArm.release + end) / 2 : freeArm.release;
  const entry = base({ filmSecond: start });
  const exit = release === end ? entry : base({ filmSecond: end, side: "left" });
  if (!entry || !exit || arrival <= start) return;
  const first: IAutoMoviePose | undefined = boundary({ filmSecond: arrival });
  if (!first) return;
  const held: IAutoMoviePose | undefined = guard && boundary({ filmSecond: start, side: "left" }, guard);
  const way = (from: number, to: number, opening: IAutoMoviePose | undefined, closure: IAutoMoviePose | undefined) =>
    prepareArmPath(limb === "leftArm" ? "left" : "right", resolve, from, to, opening, closure,
      undefined, track.held !== undefined, freeArm.collar, freeArm.thumb, freeArm.digits);
  const spans = [way(start, arrival, held ?? entry.motion?.pose, first)];
  const stages = freeArm.stages ?? [{ start: arrival, end: release }];
  let pose: IAutoMoviePose = first;
  for (const [index, stage] of stages.entries()) {
    const next = stages[index + 1];
    const until: number = next?.start ?? end;
    if (stage.end === until) continue;
    const last = stage.start === stage.end ? pose : boundary({ filmSecond: stage.end, side: "left" });
    const to = next ? boundary({ filmSecond: until }) : held ?? exit.motion?.pose;
    if (!last || (next && !to)) return;
    spans.push(way(stage.end, until, last, to));
    if (to) pose = to;
  }
  const read = (time: number) => spans.find((span) =>
    (span.start < time || span.start === start) && (time < span.end || (release < end && span.end === end)));
  return Object.assign(read, { spans: freeArm.fixed ? spans : undefined });
}
