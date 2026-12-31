import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieLoudnessMeter,
  IAutoMovieSoundLayout,
} from "@automovie/interface";

import type { DeliveryLoudnessMeter } from "./DeliveryLoudnessMeter";
import type { IDeliveryAudioFormat } from "./IDeliveryAudioFormat";
import type { IDeliveryAudioMeasurement } from "./IDeliveryAudioMeasurement";
import type { IDeliveryAudioScan } from "./IDeliveryAudioScan";
import { readDeliverySpeakers } from "./readDeliverySpeakers";

/**
 * Measures silence at exact sample frame boundaries in f32le PCM. Every channel
 * must be within the amplitude limit. Separate pipe chunks can split a float or
 * an interleaved sample frame. Sample frames from the presented count on are
 * counted for coverage but not measured, and an interval still open there ends
 * with the stream.
 *
 * When a loudness meter is supplied, the presented samples also feed it, so the
 * decoded delivery's loudness and true peak exclude codec padding. The meter
 * weighs each channel by the place of its loudspeaker. One or two channels count
 * alike without a known layout. More of them without one are not measured, and the
 * reason says so.
 *
 * @param format Decoded sample rate, interleaved channel count and layout.
 * @param settings Maximum normalized amplitude and minimum qualifying duration.
 * @param presented Sample frames the container presents, after which decoded
 *   samples are padding.
 * @param meter Creates the render's BS.1770-5 meter, when loudness is measured.
 * @returns A byte stream consumer and its complete sample, interval and
 *   loudness evidence.
 */
export function createDeliveryAudioScan(
  format: IDeliveryAudioFormat,
  settings: IAutoMovieDeliveryContentAudit.IThresholdsSilence,
  presented: number,
  meter?: DeliveryLoudnessMeter,
): IDeliveryAudioScan {
  const floatBytes: number = 4;
  const carry: Buffer = Buffer.alloc(floatBytes);
  let carryLength: number = 0;
  let sampleFrames: number = 0;
  let channel: number = 0;
  let quietStart: number | undefined;
  const silent: ISampleRange[] = [];

  const {
    maximumAmplitude,
    minimumDuration,
  }: IAutoMovieDeliveryContentAudit.IThresholdsSilence = settings;
  const [seconds, timeTicks]: typeof minimumDuration.timeBase =
    minimumDuration.timeBase;
  // The frame log decoder admits the format's channels and rate; the exact
  // tick arithmetic below needs whole thresholds and a whole presented span.
  if (
    ![seconds, timeTicks, presented].every(
      (value) => Number.isSafeInteger(value) && value > 0,
    ) ||
    !Number.isSafeInteger(minimumDuration.ticks) ||
    minimumDuration.ticks < 0 ||
    maximumAmplitude < 0 ||
    maximumAmplitude > 1
  )
    throw new Error("Invalid presented audio span or silence thresholds");

  const ticks: bigint = BigInt(timeTicks);
  const rate: bigint = BigInt(format.sampleRate);
  const minimumSamples: number = Number(
    (BigInt(minimumDuration.ticks) * BigInt(seconds) * rate + ticks - 1n) /
      ticks,
  );

  // Presented samples reach the meter in whole frames.
  const speakers: number | readonly IAutoMovieSoundLayout.ISpeaker[] | null =
    readDeliverySpeakers(format.layout, format.channels) ??
    (format.channels <= 2 ? format.channels : null);
  const loudness: IAutoMovieLoudnessMeter | undefined =
    speakers === null ? undefined : meter?.(speakers, format.sampleRate);
  /** The frame that the last chunk left open. */
  const open: Float32Array = new Float32Array(format.channels);

  function flush(end: number | null): void {
    if (
      quietStart !== undefined &&
      (end ?? Math.min(sampleFrames, presented)) - quietStart >= minimumSamples
    )
      silent.push({ start: quietStart, end });
    quietStart = undefined;
  }
  function takeFrames(samples: Float32Array): void {
    const { channels }: IDeliveryAudioFormat = format;
    const frames: number = samples.length / channels;
    const shown: number = Math.min(
      frames,
      Math.max(0, presented - sampleFrames),
    );
    // The meter may write its input. Preserve the decoder bytes and the
    // independent silence measurement, copying only the presented samples.
    if (shown > 0) loudness?.push(samples.slice(0, shown * channels));
    for (let frame: number = 0; frame < shown; ++frame) {
      const end: number = (frame + 1) * channels;
      let at: number = frame * channels;
      while (at < end && Math.abs(samples[at]!) <= maximumAmplitude) ++at;
      if (at === end) quietStart ??= sampleFrames + frame;
      else if (quietStart !== undefined) flush(sampleFrames + frame);
    }
    sampleFrames += frames;
  }
  function take(samples: Float32Array): void {
    let at: number = 0;
    if (channel > 0) {
      at = Math.min(format.channels - channel, samples.length);
      open.set(samples.subarray(0, at), channel);
      channel += at;
      if (channel !== format.channels) return;
      takeFrames(open);
    }
    channel = (samples.length - at) % format.channels;
    const end: number = samples.length - channel;
    if (end > at) takeFrames(samples.subarray(at, end));
    open.set(samples.subarray(end));
  }

  return {
    push(chunk: Buffer): void {
      let offset: number = 0;
      if (carryLength > 0) {
        offset = Math.min(floatBytes - carryLength, chunk.length);
        chunk.copy(carry, carryLength, 0, offset);
        carryLength += offset;
        if (carryLength !== floatBytes) return;
        take(Float32Array.of(carry.readFloatLE(0)));
      }
      carryLength = (chunk.length - offset) % floatBytes;
      const end: number = chunk.length - carryLength;
      if (end > offset) take(viewFloats(chunk.subarray(offset, end)));
      if (carryLength > 0) chunk.copy(carry, 0, end);
    },
    finish(): IDeliveryAudioMeasurement {
      flush(null);
      let measured: IAutoMovieLoudnessMeter.IMeasurement | undefined;
      if (loudness !== undefined) measured = loudness.measure();
      return {
        sampleFrames,
        valid: carryLength === 0 && channel === 0,
        silent,
        ...(measured === undefined
          ? {}
          : {
              loudness: {
                integratedLufs: measured.integratedLufs,
                truePeakDbtp: measured.truePeakDbtp,
              },
            }),
        ...(meter === undefined || speakers !== null
          ? {}
          : {
              unmeasured: `The loudness needs the place of each loudspeaker, and the ${format.channels} channels have the layout "${format.layout}".`,
            }),
      };
    },
  };
}

/** The little-endian floats of a chunk, copied only when it does not start on a boundary of four bytes. */
function viewFloats(bytes: Buffer): Float32Array {
  const { buffer, byteOffset }: Uint8Array = bytes.byteOffset % 4 === 0
    ? bytes
    : new Uint8Array(bytes);
  return new Float32Array(buffer, byteOffset, bytes.length / 4);
}

/**
 * A qualifying quiet run in sample frames; a null end runs to the stream end.
 */
interface ISampleRange {
  start: number;
  end: number | null;
}
