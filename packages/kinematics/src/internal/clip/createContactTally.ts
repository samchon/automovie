import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
  AutoMovieGeometryRotationOperations as Rotation,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContactAim } from "./IContactAim";
import type { IContactClip } from "./IContactClip";
import type { IContactSite } from "./IContactSite";
import type { IContactTally } from "./IContactTally";

/** Measure a contact in its support's frame, frame by frame. */
export function createContactTally({
  contact,
  chain,
  sole,
  point,
  soles,
}: IContactSite): IContactTally {
  const effectorIndex: number = AutoMovieGeometryBoneIndex[chain.effector];
  let previous: IAutoMovieVector3 | null = null;
  const tally: IContactTally = {
    slip: 0,
    gap: 0,
    turned: 0,
    penetration: 0,
    time: contact.start,
    add: (
      clip: IContactClip,
      aim: IContactAim,
      bones: IAutoMovieResolvedBones,
    ): void => {
      const origin: IAutoMovieVector3 = aim.support.position;
      const invRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
        aim.support.rotation,
      );
      const localPoint: IAutoMovieVector3 =
        AutoMovieGeometryQuaternion.rotateVector(
          invRot,
          AutoMovieGeometryVector3.subtract(point(bones), origin),
        );
      const miss: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        localPoint,
        aim.local,
      );
      const gap: number = AutoMovieGeometryVector3.length(miss);
      if (gap > tally.gap) {
        tally.gap = gap;
        tally.time = clip.time;
      }
      // A sole travels along its surface. A hand has no surface to leave.
      const along: IAutoMovieVector3 = sole
        ? AutoMovieGeometryVector3.horizontal(miss)
        : miss;
      if (previous !== null)
        tally.slip += AutoMovieGeometryVector3.distance(along, previous);
      previous = along;
      if (contact.turn !== undefined)
        tally.turned = Math.max(
          tally.turned,
          Rotation.RAD2DEG *
            AutoMovieGeometryQuaternion.angle(
              bones[effectorIndex]!.worldRotation,
              aim.effector.rotation,
            ),
        );
      for (let i: number = 0; i < soles.length; ++i) {
        const y: number = AutoMovieGeometryQuaternion.rotateVector(
          invRot,
          AutoMovieGeometryVector3.subtract(soles[i]!(bones), origin),
        ).y;
        if (-y > tally.penetration) tally.penetration = -y;
      }
    },
    misses: (): boolean =>
      tally.slip > contact.budget ||
      tally.gap > contact.budget ||
      (contact.turn !== undefined && tally.turned > contact.turn),
  };
  return tally;
}
