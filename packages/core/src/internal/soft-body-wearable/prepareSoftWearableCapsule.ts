import type {
  IAutoMovieResolvedBone,
  IAutoMovieSoftBodyResolvedCapsule,
  IAutoMovieSoftColliderBodyCapsule,
} from "@automovie/interface";

import type { ISoftWearableActor } from "./ISoftWearableActor";
import type { ISoftWearableFrame } from "./ISoftWearableFrame";
import {
  prepareSoftWearableResolvedBone,
} from "./prepareSoftWearableResolvedBone";

/**
 * Prepare a body capsule's world segment, read from a frame's actor.
 */
export function prepareSoftWearableCapsule(
  collider: IAutoMovieSoftColliderBodyCapsule,
  place: number,
): (
  frame: ISoftWearableFrame,
  step: number,
) => IAutoMovieSoftBodyResolvedCapsule {
  const from: (
    actor: ISoftWearableActor,
    step: number,
  ) => IAutoMovieResolvedBone = prepareSoftWearableResolvedBone(
    collider.capsule.from,
  );
  const to: (
    actor: ISoftWearableActor,
    step: number,
  ) => IAutoMovieResolvedBone = prepareSoftWearableResolvedBone(
    collider.capsule.to,
  );
  return (
    frame: ISoftWearableFrame,
    step: number,
  ): IAutoMovieSoftBodyResolvedCapsule => {
    const actor: ISoftWearableActor | undefined = frame.actors[place];
    if (actor === undefined)
      throw new Error(
        `wearable soft frame[${step}] is missing capsule actor "${collider.actor}"`,
      );
    return {
      id: collider.id,
      from: { ...from(actor, step).worldPosition },
      to: { ...to(actor, step).worldPosition },
      radius: collider.capsule.radius,
    };
  };
}
