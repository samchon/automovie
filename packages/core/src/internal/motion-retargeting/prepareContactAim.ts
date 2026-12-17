import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreRigidTransform } from "../../math/algebra/AutoMovieCoreRigidTransform";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { prepareInertialValue } from "../keyframes/motion-sampling/prepareInertialValue";
import { CONTACT_RELEASE_FADE } from "./CONTACT_RELEASE_FADE";
import type { IContactAim } from "./IContactAim";
import type { IContactClip } from "./IContactClip";
import type { IContactSite } from "./IContactSite";
import { IDENTITY_FRAME } from "./IDENTITY_FRAME";

/**
 * Open a contact where a limb arrives and aim the limb from then on.
 *
 * Follows `contact_update` and the toe lock of `controller.cpp` in
 * orangeduck's Motion-Matching at 57b7250e0d: the point locks where the foot
 * arrives, at the floor's height, the height offset decays, and the ankle goes
 * to the lock plus the clip's own ankle-to-toe offset. MIT License, Copyright
 * (c) 2021 Daniel Holden. Here the lock lives in the support's frame, so it
 * moves and turns with the support, and a named point or facing replaces the
 * one the limb arrived with.
 *
 * @param site The contact.
 * @param start The clip's body when the contact opens.
 * @param arrived The foot's or hand's world frame at that second, which an
 *   earlier contact may have moved off the clip.
 * @returns The aim from the clip's body at any later second of the contact.
 */
export function prepareContactAim(
  { contact, chain, sole, point }: IContactSite,
  start: IContactClip,
  arrived: IAutoMovieRigidTransform,
): (clip: IContactClip) => IContactAim {
  const opening: IAutoMovieRigidTransform =
    contact.support?.(start.time) ?? IDENTITY_FRAME;
  const back: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    opening.rotation,
  );
  const offset = (clip: IContactClip): IAutoMovieVector3 =>
    AutoMovieCoreRigidTransform.prepareLocalPoint(clip.frame(chain.effector))(
      point(clip.bones),
    );
  const touched: IAutoMovieVector3 =
    AutoMovieCoreRigidTransform.prepareLocalPoint(opening)(
      AutoMovieCoreRigidTransform.preparePoint(arrived)(offset(start)),
    );
  const onSurface: boolean = sole && contact.at === undefined;
  const held: IAutoMovieVector3 =
    contact.at ?? (onSurface ? { ...touched, y: 0 } : touched);
  const rise: (t: number) => number = prepareInertialValue(
    onSurface ? touched.y : 0,
    0,
    CONTACT_RELEASE_FADE,
    false,
  );
  const facing: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    back,
    arrived.rotation,
  );
  return (clip: IContactClip): IContactAim => {
    const support: IAutoMovieRigidTransform =
      clip.time === start.time
        ? opening
        : (contact.support?.(clip.time) ?? IDENTITY_FRAME);
    const along: IAutoMovieVector3 =
      contact.freedom === "slide"
        ? AutoMovieCoreRigidTransform.prepareLocalPoint(support)(
            point(clip.bones),
          )
        : held;
    const local: IAutoMovieVector3 = {
      x: along.x,
      y: held.y + rise(clip.time - start.time),
      z: along.z,
    };
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      support.rotation,
      contact.turn === undefined
        ? AutoMovieCoreQuaternion.multiply(
            back,
            clip.frame(chain.effector).rotation,
          )
        : facing,
    );
    return {
      support,
      local,
      effector: {
        position: AutoMovieCoreVector3.subtract(
          AutoMovieCoreRigidTransform.preparePoint(support)(local),
          AutoMovieCoreQuaternion.rotateVector(rotation, offset(clip)),
        ),
        rotation,
      },
    };
  };
}
