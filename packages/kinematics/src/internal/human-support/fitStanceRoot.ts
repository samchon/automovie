import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieHumanoidBone, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { BODY_LIMBS } from "../body-solve/BODY_LIMBS";
import type { IBearing } from "./IBearing";
import type { IStanceLive } from "./IStanceLive";
import type { IStancePlaces } from "./IStancePlaces";

/**
 * Find the root's position that brings a posture closest to its places.
 *
 * With the attitude given, the least sum of squared misses is at the mean miss. A
 * part of the trunk carries the root itself, so hands and feet do not move it. A
 * limb that no posture states says nothing about its joints, so its hip or shoulder
 * keeps the place over the ankle or wrist that it had on entry. An arm that comes to
 * a new place in such a posture places the root only where nothing else does.
 *
 * @returns `undefined` where nothing that has a place bears.
 */
export function fitStanceRoot(
  places: Pick<IStancePlaces, "levels" | "feet" | "hands" | "trunk" | "spans" | "kept">, held: readonly IBearing[],
  posed: Pick<IStanceLive, "second" | "left" | "posture" | "bones">,
): IAutoMovieVector3 | undefined {
  const { levels, feet, hands, trunk, spans, kept } = places;
  const { second, left, posture, bones } = posed;
  function miss(place: IAutoMovieVector3, point: IAutoMovieVector3): IAutoMovieVector3 {
    return V.subtract(place, Q.rotateVector(posture.rotation, point));
  }
  function mean(misses: readonly IAutoMovieVector3[]): IAutoMovieVector3 | undefined {
    return misses.length ? V.scale(misses.reduce((a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => V.add(a, b)), 1 / misses.length)
      : undefined;
  }
  const carrying: IAutoMovieVector3 | undefined = mean(held.flatMap((item: IBearing): IAutoMovieVector3[] => {
    const hold = trunk.get(item);
    return hold ? [miss(hold.place(second, left), hold.read(bones).position)] : [];
  }));
  if (carrying) return carrying;

  const turn: IAutoMovieQuaternion = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(posture.heading);
  const known: IAutoMovieVector3[] = [];
  const guessed: IAutoMovieVector3[] = [];
  for (const item of held) {
    const goal: IAutoMovieVector3 | undefined = levels.has(item) ? feet!.ankle(item, posed).position : hands.get(item)?.goal.position;
    if (!goal || !item.limb) continue;
    const [upper, lower, end]: readonly AutoMovieHumanoidBone[] = BODY_LIMBS[item.limb];
    const span: IAutoMovieVector3 | undefined = spans.get(item.limb);
    if (posture.joints.some(({ bone }): boolean => bone === upper || bone === lower)) known.push(miss(goal, bones[Index[end!]]!.worldPosition));
    else if (span && (levels.has(item) || kept.has(item)))
      known.push(miss(V.add(goal, Q.rotateVector(turn, span)), bones[Index[upper!]]!.worldPosition));
    else guessed.push(miss(goal, bones[Index[end!]]!.worldPosition));
  }
  return mean(known) ?? mean(guessed);
}
