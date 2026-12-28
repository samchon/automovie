import type {
  AutoMovieEventSoundSource,
  IAutoMovieProductionSoundEvent,
  IAutoMovieRandom,
} from "@automovie/interface";

import { CONTACT_MODES } from "../contact-foley/CONTACT_MODES";
import type { IProductionContactVoice } from "../contact-foley/IProductionContactVoice";
import { productionContactVoice } from "../contact-foley/productionContactVoice";
import { strikePulse } from "../contact-foley/strikePulse";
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
): Float64Array {
  if (limit <= 0) return new Float64Array();
  const source: AutoMovieEventSoundSource | undefined = event.sound?.source;
  if (source?.type === "graph")
    return renderSoundGraph(source, sampleRate, event.seed, limit);
  if (source && recording) {
    const gain: number = source.gain ?? 1;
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
  const pulseCount: number = Math.max(
    1,
    Math.round((contact.strike?.seconds ?? 0) * sampleRate),
  );
  const pulse: Float64Array = strikePulse(contact.strike, sampleRate, outLength);
  const sample: ReturnType<typeof prepareContactSampler> = prepareContactSampler(
    voice,
    sampleRate,
    stream,
    pulse,
    { count: pulseCount, absSumUpper: 1 + pulseCount * Number.EPSILON },
  );
  return Float64Array.from(
    { length: outLength },
    (_: unknown, index: number): number =>
      voice.level * (sample(index) * CONTACT_MODES.ringLevel + (pulse[index] ?? 0) * CONTACT_MODES.pulseLevel),
  );
}
