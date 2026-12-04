import { AUTOMOVIE_CONTACT_MODES } from "../../sound/constants/AUTOMOVIE_CONTACT_MODES";
import type { IProductionContactVoice } from "./IProductionContactVoice";

/** Sample the unit-level contact tone at a second after impact using one seeded noise value. */
export function sampleProductionContactTone(
  voice: IProductionContactVoice,
  t: number,
  noise: number,
): number {
  let value: number =
    noise *
    AUTOMOVIE_CONTACT_MODES.noiseShare *
    Math.exp(-t / voice.burstSeconds);
  for (const mode of voice.modes)
    value +=
      mode.gain *
      Math.exp(-t / mode.decaySeconds) *
      Math.sin(2 * Math.PI * mode.hz * t);
  return value;
}
