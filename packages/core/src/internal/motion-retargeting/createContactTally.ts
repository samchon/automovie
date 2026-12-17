import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreBoneIndex } from "../../kinematics/skeleton/AutoMovieCoreBoneIndex";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreRigidTransform } from "../../math/algebra/AutoMovieCoreRigidTransform";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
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
      const place: (world: IAutoMovieVector3) => IAutoMovieVector3 =
        AutoMovieCoreRigidTransform.prepareLocalPoint(aim.support);
      const miss: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        place(point(bones)),
        aim.local,
      );
      const gap: number = AutoMovieCoreVector3.length(miss);
      if (gap > tally.gap) {
        tally.gap = gap;
        tally.time = clip.time;
      }
      // A sole travels along its surface. A hand has no surface to leave.
      const along: IAutoMovieVector3 = sole
        ? AutoMovieCoreVector3.horizontal(miss)
        : miss;
      if (previous !== null)
        tally.slip += AutoMovieCoreVector3.distance(along, previous);
      previous = along;
      if (contact.turn !== undefined)
        tally.turned = Math.max(
          tally.turned,
          RAD2DEG *
            AutoMovieCoreQuaternion.angle(
              bones[AutoMovieCoreBoneIndex[chain.effector]]!.worldRotation,
              aim.effector.rotation,
            ),
        );
      for (const read of soles)
        tally.penetration = Math.max(
          tally.penetration,
          -place(read(bones)).y,
        );
    },
    misses: (): boolean =>
      tally.slip > contact.budget ||
      tally.gap > contact.budget ||
      (contact.turn !== undefined && tally.turned > contact.turn),
  };
  return tally;
}
