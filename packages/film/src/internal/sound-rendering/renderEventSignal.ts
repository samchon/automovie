import type {
  AutoMovieEventSoundSource,
  IAutoMovieProductionSoundEvent,
  IAutoMovieRandom,
} from "@automovie/interface";

import { EVENT_TONES } from "../contact-foley/EVENT_TONES";
import type { IEventTone } from "../contact-foley/IEventTone";
import type { IProductionContactVoice } from "../contact-foley/IProductionContactVoice";
import { productionContactVoice } from "../contact-foley/productionContactVoice";
import { strikePulse } from "../contact-foley/strikePulse";
import { noiseStream } from "./noiseStream";
import { prepareContactSampler } from "./prepareContactSampler";
import { prepareToneSampler } from "./prepareToneSampler";
import { renderSoundGraph } from "./renderSoundGraph";

/**
 * What one source of an event sounds like at its reference distance, at most
 * `limit` samples of it.
 *
 * A declared source is played as it is. A contact without one plays its modal
 * voice (`productionContactVoice`): the modes carry their own decay, the voice
 * lasts until it has fallen by 60 dB, and the impulse or the impact speed scales
 * all of it, since an impact's radiated pressure is linear in it. Every other
 * kind plays its fixed tone under the shared envelope.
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
  const stream: IAutoMovieRandom = noiseStream(event.seed);
  if (event.kind !== "contact") {
    const tone: IEventTone = EVENT_TONES[event.kind];
    const length: number = Math.round(tone.seconds * sampleRate);
    const sample: ReturnType<typeof prepareToneSampler> = prepareToneSampler(
      tone,
      length,
      sampleRate,
      stream,
    );
    return Float64Array.from({ length: Math.min(length, limit) }, (
      _: unknown,
      index: number,
    ): number =>
      sample(index) * 0.28 + (index === 0 ? 0.5 : 0));
  }
  const voice: IProductionContactVoice = productionContactVoice(
    event.contact,
    sampleRate / 2,
  );
  // @todo Only a contact solver knows the impulse and the time of a strike. An
  // event declares them as `sound.strike` now, and without them the pulse is one
  // sample at the level of the impact speed. Once the engine has a function that
  // gives both for the contact of a performance, `occurrenceSound` fills
  // `IContact.strike` from it.
  const pulse: Float64Array = strikePulse(event.contact?.strike, sampleRate);
  const sample: ReturnType<typeof prepareContactSampler> = prepareContactSampler(
    voice,
    sampleRate,
    stream,
    pulse,
  );
  return Float64Array.from(
    { length: Math.min(Math.round(voice.seconds * sampleRate), limit) },
    (_: unknown, index: number): number => voice.level * (sample(index) * 0.28 + (pulse[index] ?? 0) * 0.5),
  );
}
