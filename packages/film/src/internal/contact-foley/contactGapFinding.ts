import type { IAutoMovieConstraintError } from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import type { IContactGap } from "./IContactGap";

/** Warn that a body of a contact is not heard, because something of it is unknown. */
export function contactGapFinding(
  { missing, subject }: IContactGap,
  event: string,
  path: string,
): IAutoMovieConstraintError {
  const [expected, reason, fix] = {
    material: [
      "A sound of every body of a contact.",
      `Nothing states how "${subject}" sounds in contact "${event}", so it is not heard.`,
      "State `acoustic` on the touched material or on the model, or declare the event's `sound.source`.",
    ],
    size: [
      "A thickness of every body that rings by its size.",
      `No shape gives the size of "${subject}" in contact "${event}", so it is not heard.`,
      "Bind the subject to a model that has a shape, or declare its own modes in `acoustic`.",
    ],
  }[missing] as [string, string, string];
  return {
    ...productionSoundFinding("coverage", path, subject, expected, reason, fix),
    severity: "warning",
  };
}
