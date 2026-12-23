import type { IAutoMovieProductionSoundEvent } from "@automovie/interface";

import type { IEventTone } from "./IEventTone";

/**
 * Tones of the events that are no contact.
 *
 * @todo An event names no sound of its own. Once it names a source, which is a
 * recording or a graph of oscillators, noise, filters and envelopes, the mix
 * reads that source, an event without one is silent and listed, and this table
 * goes.
 */
export const EVENT_TONES: Readonly<Record<Exclude<IAutoMovieProductionSoundEvent["kind"], "contact">, IEventTone>> = {
  arrival: {
    seconds: 0.7,
    sample: (t, share): number => Math.sin(2 * Math.PI * (58 + 42 * share) * t),
  },
  break: {
    seconds: 0.48,
    sample: (t, _share, noise): number => noise * 0.9 + Math.sin(2 * Math.PI * 190 * t) * 0.3,
  },
  reveal: {
    seconds: 1.1,
    sample: (t, share): number =>
      Math.sin(2 * Math.PI * (220 + 440 * share) * t) * 0.7 + Math.sin(2 * Math.PI * 330 * t) * 0.3,
  },
  transition: {
    seconds: 0.55,
    sample: (t, _share, noise): number => noise * 0.25 + Math.sin(2 * Math.PI * 88 * t) * 0.5,
  },
};
