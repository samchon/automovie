import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieProductionSoundEvent } from "@automovie/interface";

import { CONTACT_MODES } from "./CONTACT_MODES";
import type { ContactModeMaterial } from "./ContactModeMaterial";
import type { IProductionContactMode } from "./IProductionContactMode";
import type { IProductionContactVoice } from "./IProductionContactVoice";
import { beamThickness } from "./beamThickness";
import { resolveContactMaterial } from "./resolveContactMaterial";

/**
 * The modal voice of one contact: every participant's audible modes, the
 * contact-noise burst, the amplitude its impulse or impact speed gives and how
 * long it rings.
 *
 * A body that rings by its substance bends along its length and along its width,
 * each with a share of the sound by its own span. A bar has nearly no width, so it
 * sounds as a bar, and a pane by both. Ground has no size, so of it only the burst
 * is heard.
 *
 * Modes outside [audibleHz, nyquistHz) are dropped: below the audible band they
 * would only spend samples, and at or above Nyquist they would alias. The voice
 * lasts until its slowest mode or the burst has decayed by 60 dB, ln 1000 time
 * constants, after a declared contact has ended.
 */
export function productionContactVoice(
  { participants, impactSpeed, strike }: IAutoMovieProductionSoundEvent.IContact,
  nyquistHz: number,
): IProductionContactVoice {
  const modes: IProductionContactMode[] = [];
  let burstSeconds: number = 0;
  for (const { material, edges } of participants) {
    const row: ContactModeMaterial = resolveContactMaterial(material);
    burstSeconds = Math.max(burstSeconds, row.contactSeconds);
    if (row.kind === "modes") {
      modes.push(
        ...row.modes.filter(({ hz }): boolean => hz >= CONTACT_MODES.audibleHz && hz < nyquistHz),
      );
      continue;
    }
    if (!edges) continue;
    const [length, width] = edges;
    const thickness: number = beamThickness(row, edges);
    for (const span of [length, width])
      CONTACT_MODES.beamRoots.forEach((root: number, index: number): void => {
        const hz: number =
          (root * root * row.waveSpeed * thickness) /
          (2 * Math.PI * Math.sqrt(12) * span * span);
        if (hz >= CONTACT_MODES.audibleHz && hz < nyquistHz)
          modes.push({
            hz,
            decaySeconds: 1 / (Math.PI * hz * row.lossFactor),
            gain: (CONTACT_MODES.beamGains[index]! * span) / (length + width),
          });
      });
  }
  const strikeSeconds: number | undefined = strike?.seconds;
  burstSeconds = strikeSeconds ?? burstSeconds;
  const slowest: number = modes.reduce(
    (longest: number, mode: IProductionContactMode): number =>
      Math.max(longest, mode.decaySeconds),
    burstSeconds,
  );
  return {
    modes,
    burstSeconds,
    level: strike?.impulse ?? impactSpeed,
    seconds: AutoMovieGeometryMath.log(1000) * slowest + (strikeSeconds ?? 0),
  };
}
