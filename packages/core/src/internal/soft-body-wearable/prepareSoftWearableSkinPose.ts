import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { ISoftWearableActor } from "./ISoftWearableActor";
import type { ISoftWearableFrame } from "./ISoftWearableFrame";
import {
  prepareSoftWearableResolvedBone,
} from "./prepareSoftWearableResolvedBone";

/**
 * Prepare the skin actor's resolved frames of the bones the skin weights name.
 */
export function prepareSoftWearableSkinPose(
  name: string,
  bones: readonly AutoMovieHumanoidBone[],
  place: number,
): (
  frame: ISoftWearableFrame,
  step: number,
) => IAutoMovieResolvedBone[] {
  const resolved: ((
    actor: ISoftWearableActor,
    step: number,
  ) => IAutoMovieResolvedBone)[] = bones.map(prepareSoftWearableResolvedBone);
  return (
    frame: ISoftWearableFrame,
    step: number,
  ): IAutoMovieResolvedBone[] => {
    const actor: ISoftWearableActor | undefined = frame.actors[place];
    if (actor === undefined)
      throw new Error(
        `wearable soft frame[${step}] is missing skin actor "${name}"`,
      );
    return resolved.map(
      (
        read: (
          actor: ISoftWearableActor,
          step: number,
        ) => IAutoMovieResolvedBone,
      ): IAutoMovieResolvedBone => read(actor, step),
    );
  };
}
