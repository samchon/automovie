import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IGoalTrack } from "./IGoalTrack";
import type { IInterruptedReach } from "./IInterruptedReach";

/**
 * Let the unit of a reach that is under way go on beneath the reach that redirects it.
 *
 * The new reach leaves from where the old unit would have brought the wrist. What
 * the old unit still has to move is added to it, so the hand turns off with the
 * speed it has and arrives where the new reach leads.
 *
 * @reference E. A. Henis, T. Flash, "A Computational Mechanism to Account for Averaged Modified Hand Trajectories",
 *   NIPS 4, 1991, abstract: the vectorial addition of two independent point-to-point motion units,
 *   https://proceedings.neurips.cc/paper/1991/hash/7d04bbbe5494ae9d2f5a76aa1c00fa2f-Abstract.html
 */
export function layReach(track: IGoalTrack, { track: rest, end, wrist }: IInterruptedReach): IGoalTrack {
  const { share } = Sampling.prepareMinimumJerk();
  const back: Frame["rotation"] = Q.inverse(wrist.rotation);
  return { ...track, freeArm: undefined, at(instant, owner) {
    const next = track.at(instant, owner);
    const { filmSecond } = instant;
    if (!next.success || !next.value || filmSecond >= end) return next;
    const left = rest.at(instant, owner);
    if (!left.success || !left.value) return left.success ? next : left;
    const { point, rotation, bend } = next.value;
    const old = left.value;
    return { success: true, value: { ...next.value,
      point: V.add(point, V.subtract(old.point, wrist.position)),
      ...(rotation && old.rotation && { rotation: Q.normalize(Q.multiply(Q.multiply(old.rotation, back), rotation)) }),
      bend: V.prepareLerp(old.bend, bend)(share((filmSecond - track.start) / (end - track.start))) } };
  } };
}
