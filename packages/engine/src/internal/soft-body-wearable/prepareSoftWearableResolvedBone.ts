import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import {
  AutoMovieEngineBoneIndex,
} from "../../kinematics/AutoMovieEngineBoneIndex";
import type { ISoftWearableActor } from "./ISoftWearableActor";

/**
 * Prepare a required bone's place and preserve its own refusal at the read.
 */
export function prepareSoftWearableResolvedBone(
  name: AutoMovieHumanoidBone,
): (
  actor: ISoftWearableActor,
  step: number,
) => IAutoMovieResolvedBone {
  const place: number = AutoMovieEngineBoneIndex[name];
  return (actor, step): IAutoMovieResolvedBone => {
    if (actor.repeated[place])
      throw new Error(`wearable soft frame[${step}] repeats bone "${name}"`);
    const bone = actor.records[place];
    if (bone === undefined)
      throw new Error(`wearable soft frame[${step}] is missing bone "${name}"`);
    return bone;
  };
}
