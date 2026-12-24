import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { CONTACT_RELEASE_FADE } from "./CONTACT_RELEASE_FADE";
import type { IContactAim } from "./IContactAim";
import type { IContactClip } from "./IContactClip";
import type { IContactSite } from "./IContactSite";
import type { IContactStep } from "./IContactStep";
import { prepareContactAim } from "./prepareContactAim";
import { prepareInertialTransform } from "./prepareInertialTransform";

/**
 * String one limb's corrected contacts together over the clip.
 *
 * Each contact opens where the one before it, or its release, has the limb. A
 * release returns to the clip on the decay of `prepareInertialTransform`, with
 * the limb's own speed at the release.
 *
 * @param sites The contacts in time order, without overlap.
 * @param read The clip's body at a second.
 * @param duration The clip's length, seconds.
 * @param step Seconds over which speeds are read, positive.
 * @returns The limb's place at a second, or null while it follows the clip.
 */
export function prepareContactLimb(
  sites: readonly IContactSite[],
  read: (time: number) => IContactClip,
  duration: number,
  step: number,
): (time: number) => IContactStep | null {
  const pieces: {
    site: IContactSite;
    at: (time: number) => IContactStep | null;
  }[] = [];
  const at = (time: number): IContactStep | null => {
    for (let i: number = pieces.length - 1; i >= 0; --i)
      if (pieces[i]!.site.contact.start <= time) return pieces[i]!.at(time);
    return null;
  };
  for (const site of sites) {
    const { contact, chain, end }: IContactSite = site;
    const clipAt = (time: number): IAutoMovieRigidTransform =>
      read(time).frame(chain.effector);
    const aim: (clip: IContactClip) => IContactAim = prepareContactAim(
      site,
      read(contact.start),
      at(contact.start)?.effector ?? clipAt(contact.start),
    );
    let carry: ReturnType<typeof prepareInertialTransform> | undefined;
    const fade = (time: number): IAutoMovieRigidTransform => {
      if (carry === undefined) {
        const h: number = Math.min(step, end - contact.start, duration - end);
        carry = prepareInertialTransform(
          [
            scaled(aim(read(end - h)).effector),
            scaled(aim(read(end)).effector),
          ],
          [scaled(clipAt(end)), scaled(clipAt(end + h))],
          h,
          CONTACT_RELEASE_FADE,
        );
      }
      const { translation, rotation }: IAutoMovieTransform = carry(
        time - end,
        scaled(clipAt(time)),
      );
      return { position: translation, rotation };
    };
    pieces.push({
      site,
      at: (time: number): IContactStep | null => {
        if (time < end || (time === end && end === duration)) {
          const aimed: IContactAim = aim(read(time));
          return { effector: aimed.effector, contact: { site, aim: aimed } };
        }
        return time < end + CONTACT_RELEASE_FADE
          ? { effector: fade(time), contact: null }
          : null;
      },
    });
  }
  return at;
}

const UNIT_SCALE = { x: 1, y: 1, z: 1 } as const;

function scaled({
  position,
  rotation,
}: IAutoMovieRigidTransform): IAutoMovieTransform {
  return { translation: position, rotation, scale: UNIT_SCALE };
}
