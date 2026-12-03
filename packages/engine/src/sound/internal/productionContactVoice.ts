import type {
  AutoMovieAcousticMaterial,
  IAutoMovieProductionSoundEvent,
} from "@automovie/interface";

import { AUTOMOVIE_CONTACT_MODES } from "../constants/AUTOMOVIE_CONTACT_MODES";

/*
 * The modal voice of one contact: every participant's audible modes, the
 * contact-noise burst, the amplitude its impact speed gives and how long it
 * rings.
 *
 * A contact without quantities, from a plan stored before they existed, is one
 * soft participant of the reference size struck at the reference speed.
 *
 * Modes outside [audibleHz, nyquistHz) are dropped: below the audible band they
 * would only spend samples, and at or above Nyquist they would alias. The voice
 * lasts until its slowest mode or the burst has decayed by 60 dB, ln 1000 time
 * constants.
 */
export function productionContactVoice(
  contact: IAutoMovieProductionSoundEvent.IContact | undefined,
  nyquistHz: number,
): productionContactVoice.IVoice {
  const participants: readonly IProductionContactVoiceParticipant[] =
    contact?.participants ?? [
      {
        material: "soft",
        sizeMeters: AUTOMOVIE_CONTACT_MODES.referenceSizeMeters,
      },
    ];
  const modes: productionContactVoice.IMode[] = [];
  let burstSeconds: number = 0;
  for (const participant of participants) {
    const row: IProductionContactVoiceMaterial =
      AUTOMOVIE_CONTACT_MODES.materials[participant.material];
    burstSeconds = Math.max(burstSeconds, row.contactSeconds);
    if (row.kind === "thud") {
      modes.push({ hz: row.hz, decaySeconds: row.decaySeconds, gain: 1 });
      continue;
    }
    AUTOMOVIE_CONTACT_MODES.beamRoots.forEach(
      (root: number, index: number): void => {
        const hz: number =
          (root * root * row.waveSpeed * AUTOMOVIE_CONTACT_MODES.slenderness) /
          (2 * Math.PI * Math.sqrt(12) * participant.sizeMeters);
        if (hz < AUTOMOVIE_CONTACT_MODES.audibleHz || hz >= nyquistHz) return;
        modes.push({
          hz,
          decaySeconds: 1 / (Math.PI * hz * row.lossFactor),
          gain: AUTOMOVIE_CONTACT_MODES.beamGains[index]!,
        });
      },
    );
  }
  const slowest: number = modes.reduce(
    (longest: number, mode: productionContactVoice.IMode): number =>
      Math.max(longest, mode.decaySeconds),
    burstSeconds,
  );
  return {
    modes,
    burstSeconds,
    level:
      (contact?.impactSpeed ?? AUTOMOVIE_CONTACT_MODES.referenceSpeed) /
      AUTOMOVIE_CONTACT_MODES.referenceSpeed,
    seconds: Math.log(1000) * slowest,
  };
}

export namespace productionContactVoice {
  /*
   * A contact's synthesis inputs, derived once per mixed event.
   */
  export interface IVoice {
    /*
     * Audible damped modes of every participant.
     */
    modes: IMode[];

    /*
     * Decay time constant in seconds of the seeded contact-noise burst: the
     * longest participant contact duration.
     */
    burstSeconds: number;

    /*
     * Amplitude factor, impact speed over the reference speed.
     */
    level: number;

    /*
     * Duration in seconds until the slowest component has fallen by 60 dB.
     */
    seconds: number;
  }

  /*
   * One damped sinusoid.
   */
  export interface IMode {
    /*
     * Frequency in Hz.
     */
    hz: number;

    /*
     * Amplitude decay time constant in seconds.
     */
    decaySeconds: number;

    /*
     * Relative amplitude.
     */
    gain: number;
  }

  /*
   * The voice's unit-level value `t` seconds after the impact, from one seeded
   * noise sample in (-1, 1). Every component carries its own decay.
   */
  export function productionContactTone(voice: productionContactVoice.IVoice, t: number, noise: number): number {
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
}

type IProductionContactVoiceParticipant = Pick<
  IAutoMovieProductionSoundEvent.IContactParticipant,
  "material" | "sizeMeters"
>;

type IProductionContactVoiceMaterial =
  (typeof AUTOMOVIE_CONTACT_MODES)["materials"][AutoMovieAcousticMaterial];
