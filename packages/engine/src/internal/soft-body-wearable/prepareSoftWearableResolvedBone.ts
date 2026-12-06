import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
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
  const place: number = BONE_INDEX[name];
  return (actor: ISoftWearableActor, step: number): IAutoMovieResolvedBone => {
    if (actor.repeated[place])
      throw new Error(`wearable soft frame[${step}] repeats bone "${name}"`);
    const bone: IAutoMovieResolvedBone | undefined = actor.records[place];
    if (bone === undefined)
      throw new Error(`wearable soft frame[${step}] is missing bone "${name}"`);
    return bone;
  };
}
