import { IAutoMovieProductionSoundEvent } from "@automovie/interface";

import { productionContactVoice } from "./productionContactVoice";

/*
 * Evaluate only the selected semantic event's procedural tone.
 *
 * Every kind but `contact` is a fixed tone the mixer shapes with its shared
 * envelope. A contact is modal synthesis whose modes carry their own decay
 * (`productionContactVoice`); this evaluates the default contact, one soft
 * participant at the reference size and speed, with no band limit. The mixer
 * plays each contact event's own planned quantities instead.
 */
export function productionSoundEventTone(
  kind: IAutoMovieProductionSoundEvent["kind"],
  t: number,
  normalized: number,
  noise: number,
): number {
  switch (kind) {
    case "contact":
      return productionContactVoice.tone(
        productionContactVoice(undefined, Infinity),
        t,
        noise,
      );
    case "arrival":
      return Math.sin(2 * Math.PI * (58 + 42 * normalized) * t);
    case "break":
      return noise * 0.9 + Math.sin(2 * Math.PI * 190 * t) * 0.3;
    case "reveal":
      return (
        Math.sin(2 * Math.PI * (220 + 440 * normalized) * t) * 0.7 +
        Math.sin(2 * Math.PI * 330 * t) * 0.3
      );
    case "transition":
      return noise * 0.25 + Math.sin(2 * Math.PI * 88 * t) * 0.5;
  }
}
