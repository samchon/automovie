import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPrepareSupportHeldFramesHeld } from "../../locomotion/IPrepareSupportHeldFramesHeld";
import type { ISupportContactForm } from "../../support-contacts/ISupportContactForm";
import type { SupportContactForm } from "../../support-contacts/SupportContactForm";
import type { IDatum } from "./IDatum";
import type { IHold } from "./IHold";
import { prepareDatum } from "./prepareDatum";

/**
 * Bind each anatomical datum once. Its bone and local offset come from
 * the body's finite socket set. World goals and poses stay live.
 */
export function prepareHold(
  form: SupportContactForm,
): (
  held: IPrepareSupportHeldFramesHeld,
) => IHold {
  type Entry = { point: IAutoMovieVector3 | undefined; datum: IDatum };
  const sockets: Partial<Record<AutoMovieHumanoidBone, Entry[]>> = {};
  return (held: IPrepareSupportHeldFramesHeld): IHold => {
    const contact: ISupportContactForm = form(held.contact)(held.at);
    if (contact.bearing !== undefined) return { held, target: undefined };
    const { bone, point }: ISupportContactForm["target"] = contact.target;
    const entries: Entry[] = sockets[bone] ??= [];
    for (const entry of entries) {
      const local: IAutoMovieVector3 | undefined = entry.point;
      if (local === point || (local !== undefined && point !== undefined &&
          Object.is(local.x, point.x) && Object.is(local.y, point.y) && Object.is(local.z, point.z)))
        return { held, target: entry.datum };
    }
    const datum: IDatum = prepareDatum(contact.target);
    entries.push({ point, datum });
    return { held, target: datum };
  };
}
