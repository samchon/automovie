import type {
  AutoMovieEventSoundSource,
  IAutoMovieProductionSoundEvent,
  IAutoMovieRandom,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { CONTACT_MODES } from "../contact-foley/CONTACT_MODES";
import type { IProductionContactVoice } from "../contact-foley/IProductionContactVoice";
import { productionContactVoice } from "../contact-foley/productionContactVoice";
import { strikePulse } from "../contact-foley/strikePulse";
import { strikePulseCount } from "../contact-foley/strikePulseCount";
import type { colourNoise } from "./colourNoise";
import { noiseStream } from "./noiseStream";
import { prepareContactSampler } from "./prepareContactSampler";
import { renderSoundGraph } from "./renderSoundGraph";

/**
 * What one source of an event sounds like at its reference distance, at most
 * `limit` samples of it.
 *
 * A declared source is played as it is. A contact without one plays its modal
 * voice (`productionContactVoice`): the modes carry their own decay, the voice
 * lasts until it has fallen by 60 dB, and the impulse or the impact speed scales
 * all of it, since an impact's radiated pressure is linear in it. Any other event
 * without a source is silent, and so is a contact of which no body is known.
 *
 * @param recording The adopted samples of a declared recording. An event whose
 *   recording is absent sounds as one without a source.
 */
export function renderEventSignal(
  event: IAutoMovieProductionSoundEvent,
  sampleRate: number,
  limit: number,
  recording?: Float32Array<ArrayBufferLike>,
  work?: IAutoMovieWorkObserver,
  filters?: colourNoise.IFilters,
  releases?: (() => void)[],
): Float64Array {
  if (limit <= 0) return new Float64Array();
  const source: AutoMovieEventSoundSource | undefined = event.sound?.source;
  if (source?.type === "graph")
    return renderSoundGraph(source, sampleRate, event.seed, limit, work, filters, releases);
  if (source && recording) {
    const gain: number = source.gain ?? 1;
    if (work && releases)
      releases.push(work.reserve(Math.min(recording.length, limit) * Float64Array.BYTES_PER_ELEMENT));
    work?.debit("operations", Math.min(recording.length, limit));
    work?.debit("traversed", Math.min(recording.length, limit) * (Float32Array.BYTES_PER_ELEMENT + Float64Array.BYTES_PER_ELEMENT));
    return Float64Array.from(
      recording.subarray(0, limit),
      (value: number): number => value * gain,
    );
  }
  const { contact }: IAutoMovieProductionSoundEvent = event;
  if (event.kind !== "contact" || !contact?.participants.length)
    return new Float64Array();
  const voice: IProductionContactVoice = productionContactVoice(
    contact,
    sampleRate / 2,
  );
  const outLength: number = Math.min(Math.round(voice.seconds * sampleRate), limit);
  if (outLength <= 0) return new Float64Array();
  const stream: IAutoMovieRandom = noiseStream(event.seed);
  // An event may declare the impulse and the time of its strike as `sound.strike`.
  // Without them the pulse is one sample at the level of the impact speed.
  const pulseCount: number = strikePulseCount(contact.strike, sampleRate);
  const pulseLength: number = Math.min(outLength, pulseCount);
  const releasePulse = work?.reserve(pulseLength * Float64Array.BYTES_PER_ELEMENT);
  let releaseModes: (() => void) | undefined;
  try {
    work?.debit("operations", pulseLength);
    work?.debit("traversed", pulseLength * Float64Array.BYTES_PER_ELEMENT);
    const pulse: Float64Array = strikePulse(
      contact.strike,
      sampleRate,
      outLength,
      pulseCount,
    );
    const sample: ReturnType<typeof prepareContactSampler> = prepareContactSampler(
      voice,
      sampleRate,
      stream,
      pulse,
      outLength < pulseCount
        ? {
            count: pulseCount,
            absSumLower: 1,
            absSumUpper: 1 + 4 * pulseCount * Number.EPSILON,
            exactAbsSum: (): number => {
              const release = work?.reserve(pulseCount * Float64Array.BYTES_PER_ELEMENT);
              try {
                work?.debit("operations", pulseCount);
                work?.debit("traversed", 2 * pulseCount * Float64Array.BYTES_PER_ELEMENT);
                const full: Float64Array = strikePulse(
                  contact.strike,
                  sampleRate,
                  pulseCount,
                  pulseCount,
                );
                let sum: number = 0;
                for (let i: number = 0; i < full.length; ++i)
                  sum += Math.abs(full[i]!);
                return sum;
              } finally {
                release?.();
              }
            },
          }
        : undefined,
      work && ((bytes): void => {
        releaseModes = work.reserve(bytes);
      }),
    );
    work?.debit("operations", outLength);
    work?.debit("traversed", outLength * Float64Array.BYTES_PER_ELEMENT);
    if (work && releases)
      releases.push(work.reserve(outLength * Float64Array.BYTES_PER_ELEMENT));
    const out: Float64Array = new Float64Array(outLength);
    for (let index: number = 0; index < outLength; ++index)
      out[index] =
        voice.level *
        (sample(index) * CONTACT_MODES.ringLevel +
          (pulse[index] ?? 0) * CONTACT_MODES.pulseLevel);
    return out;
  } finally {
    releaseModes?.();
    releasePulse?.();
  }
}
