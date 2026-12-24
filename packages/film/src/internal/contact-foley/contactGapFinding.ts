import type { IAutoMovieConstraintError } from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { CONTACT_MODES } from "./CONTACT_MODES";
import type { IContactGap } from "./IContactGap";

/** Warn that a contact is heard with a reference in place of a missing quantity. */
export function contactGapFinding(
  gap: IContactGap,
  event: string,
  path: string,
): IAutoMovieConstraintError {
  const [expected, reason, fix] = {
    model: [
      "A model for every participant of a contact.",
      `Contact "${event}" has no model for "${gap.subject}", so a soft body of ${CONTACT_MODES.referenceSizeMeters} m is heard.`,
      "Bind the subject to its model, or declare the event's `sound.source`.",
    ],
    size: [
      "A model with a measurable size for a body that rings by its size.",
      `Nothing gives the size of "${gap.subject}" in contact "${event}", so it rings as a body of ${CONTACT_MODES.referenceSizeMeters} m.`,
      "Bind the subject to a model that has a shape, or declare its own modes in `acoustic`.",
    ],
    speed: [
      "A participant that moves into the contact.",
      `Nothing that contact "${event}" names moves at its moment, so it is heard as a strike at ${CONTACT_MODES.referenceSpeed} m/s.`,
      "Name the body that moves, place the event at the moment of the contact, or declare `sound.strike`.",
    ],
  }[gap.missing] as [string, string, string];
  return {
    ...productionSoundFinding("coverage", path, gap.subject ?? event, expected, reason, fix),
    severity: "warning",
  };
}
