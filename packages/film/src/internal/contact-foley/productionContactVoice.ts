import type { IAutoMovieProductionSoundEvent } from "@automovie/interface";

import { CONTACT_MODES } from "./CONTACT_MODES";
import type { ContactModeMaterial } from "./ContactModeMaterial";
import type { IProductionContactMode } from "./IProductionContactMode";
import type { IProductionContactVoice } from "./IProductionContactVoice";
import type { IProductionContactVoiceParticipant } from "./IProductionContactVoiceParticipant";
import { resolveContactMaterial } from "./resolveContactMaterial";

/**
 * The modal voice of one contact: every participant's audible modes, the
 * contact-noise burst, the amplitude its impulse or impact speed gives and how
 * long it rings.
 *
 * A contact without quantities, from a plan stored before they existed, is one
 * soft participant of the reference size struck at the reference speed.
 *
 * Modes outside [audibleHz, nyquistHz) are dropped: below the audible band they
 * would only spend samples, and at or above Nyquist they would alias. The voice
 * lasts until its slowest mode or the burst has decayed by 60 dB, ln 1000 time
 * constants, after a declared contact has ended.
 */
export function productionContactVoice(
  contact: IAutoMovieProductionSoundEvent.IContact | undefined,
  nyquistHz: number,
): IProductionContactVoice {
  const participants: readonly IProductionContactVoiceParticipant[] =
    contact?.participants ?? [
      {
        material: "soft",
        sizeMeters: CONTACT_MODES.referenceSizeMeters,
      },
    ];
  const modes: IProductionContactMode[] = [];
  let burstSeconds: number = 0;
  for (const participant of participants) {
    const row: ContactModeMaterial = resolveContactMaterial(
      participant.material,
    );
    burstSeconds = Math.max(burstSeconds, row.contactSeconds);
    if (row.kind === "modes") {
      modes.push(
        ...row.modes.filter(({ hz }): boolean => hz >= CONTACT_MODES.audibleHz && hz < nyquistHz),
      );
      continue;
    }
    CONTACT_MODES.beamRoots.forEach(
      (root: number, index: number): void => {
        const hz: number =
          (root * root * row.waveSpeed * (row.slenderness ?? CONTACT_MODES.slenderness)) /
          (2 * Math.PI * Math.sqrt(12) * participant.sizeMeters);
        if (hz < CONTACT_MODES.audibleHz || hz >= nyquistHz) return;
        modes.push({
          hz,
          decaySeconds: 1 / (Math.PI * hz * row.lossFactor),
          gain: CONTACT_MODES.beamGains[index]!,
        });
      },
    );
  }
  const strike: IAutoMovieProductionSoundEvent.IContact["strike"] = contact?.strike;
  burstSeconds = strike?.seconds ?? burstSeconds;
  const slowest: number = modes.reduce(
    (longest: number, mode: IProductionContactMode): number =>
      Math.max(longest, mode.decaySeconds),
    burstSeconds,
  );
  return {
    modes,
    burstSeconds,
    level: strike
      ? strike.impulse / CONTACT_MODES.referenceImpulse
      : (contact?.impactSpeed ?? CONTACT_MODES.referenceSpeed) /
        CONTACT_MODES.referenceSpeed,
    seconds: Math.log(1000) * slowest + (strike?.seconds ?? 0),
  };
}
