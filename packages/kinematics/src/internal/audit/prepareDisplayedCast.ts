import {
  AutoMovieGeometryViolationCollector,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { Rigs } from "../performance/retainedRigs";
import { prepareDisplayedPose } from "./prepareDisplayedPose";

/** Share one decoded cast at each requested time, including continuity refinements. */
export function prepareDisplayedCast(
  display: Motion.IDisplayedCast,
  rigs: Rigs | undefined,
) {
  const poses = new Map<string, NonNullable<ReturnType<typeof prepareDisplayedPose>>>();
  const cache = new Map<number, Map<string, Map<string, Frame>>>();
  const collector = new AutoMovieGeometryViolationCollector();
  let failure: ReturnType<typeof motionFailure> | undefined;
  function read(time: number): Map<string, Map<string, Frame>> | undefined {
    if (failure) return undefined;
    const known = cache.get(time);
    if (known) return known;
    const result = new Map<string, Map<string, Frame>>();
    function refuse(kind: string, id: string, reason: string, bone?: string) {
      failure = motionFailure("motion.humanVerdicts", kind, time, "one complete displayed pose per Human",
        reason, ["display", id, ...(bone === undefined ? [] : [bone])]);
      return undefined;
    }
    for (const { subject, bones } of display.read(time)) {
      if (result.has(subject))
        return refuse("duplicate", subject, "The displayed performer is repeated.");
      const pose = poses.get(subject);
      if (!pose)
        return refuse("reference", subject, "The displayed subject is outside the selected Human cast.");
      const frames = new Map<string, Frame>();
      for (const { bone, position, rotation } of bones) {
        if (!pose.names.has(bone))
          return refuse("reference", subject, "The rig has no such bone.", bone);
        if (frames.has(bone))
          return refuse("duplicate", subject, "The displayed bone is repeated.", bone);
        collector.unitQuaternion("rotation", rotation, "displayed rotation");
        if (collector.items.length || ![position.x, position.y, position.z,
          rotation.x, rotation.y, rotation.z, rotation.w].every(Number.isFinite))
          return refuse("range", subject, "A displayed frame is nonfinite or its rotation is not unit.", bone);
        frames.set(bone, {
          position: { ...position },
          rotation: Q.normalize(rotation),
        });
      }
      if (frames.size !== pose.names.size) for (const name of pose.names)
        if (!frames.has(name))
          return refuse("reference", subject, "The displayed bone is missing.", name);
      result.set(subject, frames);
    }
    for (const id of poses.keys())
      if (!result.has(id))
        return refuse("reference", id, "The displayed performer is missing.");
    cache.set(time, result);
    return result;
  }
  return {
    poses,
    begin(ids: readonly string[], time: number) {
      cache.clear();
      for (const id of ids) if (!poses.has(id)) {
        const skeleton = rigs?.get(id)?.skeleton;
        const pose = skeleton && prepareDisplayedPose(skeleton);
        if (!pose) {
          failure = motionFailure("motion.humanVerdicts", "reference", id,
            "a complete retained skeleton with free roots",
            "The displayed pose lacks a rig or a parent frame for a constrained joint.", ["display", id]);
          return undefined;
        }
        poses.set(id, pose);
      }
      return read(time);
    },
    refine(id: string, time: number) { return read(time)?.get(id) ?? null; },
    get failure() { return failure; },
  };
}
