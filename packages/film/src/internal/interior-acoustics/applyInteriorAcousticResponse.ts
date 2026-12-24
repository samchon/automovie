import type {
  IAutoMovieApplyInteriorAcousticResponse,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { filterMinimumPhase } from "../sound-spectrum/filterMinimumPhase";
import type { ILateTail } from "./ILateTail";
import { bandShare } from "./bandShare";
import { prepareLateTail } from "./prepareLateTail";

/**
 * Mean time between two reflections over the reverberation time, for a room of
 * no declared size whose surfaces absorb a fifth of the energy: Eyring's
 * equation gives `−ln(1 − 0.2) / ln(10⁶)`. A hall with a long reverberation is
 * larger than a bathroom with a short one.
 */
const FREE_TIME: number = -Math.log(0.8) / Math.log(1e6);

/**
 * Give a dry sound the response of its room.
 *
 * In the listener's room the late reverberation follows the direct sound, with
 * the direct energy over the declared ratio, until it is 60 dB down. Where the
 * room declares its bands, each has a tail of its own length and of the energy
 * that its length holds. The size of the room gives the mean path between two
 * reflections, four times the volume over the surface. `tail` lets a caller keep
 * the prepared network of a room for its other sounds. Without `direct`, the
 * listener's room gives the reverberation alone.
 *
 * @reference Smith, "Physical Audio Signal Processing", section "Mean Free
 *   Path", https://ccrma.stanford.edu/~jos/pasp/Mean_Free_Path.html
 */
export function applyInteriorAcousticResponse(
  props: IAutoMovieApplyInteriorAcousticResponse.IProps,
  tail: typeof prepareLateTail = prepareLateTail,
  direct: boolean = true,
): IAutoMovieResult<Float32Array<ArrayBufferLike>, IAutoMovieConstraintError> {
  if (props.channels <= 0)
    throw new Error("acoustic response channels must be positive");
  if (props.sampleRate <= 0)
    throw new Error("acoustic response sample rate must be positive");
  if (props.samples.length % props.channels !== 0)
    throw new Error("acoustic response PCM must contain complete frames");
  if (props.samples.length === 0)
    throw new Error("acoustic response PCM must not be empty");

  if (!props.response.success)
    return { ...props.response, value: props.samples.slice() };
  const response = props.response.value;
  const warnings: readonly IAutoMovieConstraintError[] = props.response.warnings ??
    [];
  function accept(
    value: Float32Array<ArrayBufferLike>,
  ): IAutoMovieResult.ISuccess<Float32Array<ArrayBufferLike>, IAutoMovieConstraintError> {
    return {
      success: true,
      value,
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  }
  function refuse(
    field: "transmissionGain" | "reverberationTimeSeconds" | "directToDiffuseRatio" | "room" | "bands",
    expected: string,
    reason: string,
  ): IAutoMovieResult.IFailure<Float32Array<ArrayBufferLike>, IAutoMovieConstraintError> {
    return {
      success: false,
      value: props.samples.slice(),
      errors: [
        productionSoundFinding(
          "range",
          `$input.response.value.${field}`,
          response[field],
          expected,
          reason,
          "Supply the measured room parameter for the selected response path.",
        ),
      ],
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  }
  if (response.type !== "available")
    throw new Error("A successful acoustic response needs consumable room parameters");
  if (response.path === "outdoor") return accept(props.samples.slice());
  if (response.path === "different-room") {
    const gain: number | null = response.transmissionGain;
    if (gain !== null && gain >= 0 && gain <= 1) {
      const src: Float32Array<ArrayBufferLike> = props.samples;
      const scaled: Float32Array<ArrayBuffer> = new Float32Array(src.length);
      for (let i: number = 0; i < src.length; ++i) scaled[i] = src[i]! * gain;
      return accept(scaled);
    }
    return refuse(
      "transmissionGain",
      "A finite gain in [0, 1].",
      "different-room response needs a transmission gain in [0, 1]",
    );
  }

  const reverberation: number | null = response.reverberationTimeSeconds;
  const ratio: number | null = response.directToDiffuseRatio;
  if (reverberation !== null && reverberation > 0) {
    // Valid positive reverberation time.
  } else
    return refuse(
      "reverberationTimeSeconds", "A finite positive duration.",
      "same-room response needs a positive reverberation time",
    );
  if (ratio !== null && ratio > 0) {
    // Valid positive energy ratio.
  } else
    return refuse(
      "directToDiffuseRatio", "A positive energy ratio.",
      "same-room response needs a positive direct-to-diffuse ratio",
    );
  const { room, bands }: typeof response = response;
  if (
    room !== undefined &&
    (room.volumeCubicMeters <= 0 ||
      room.surfaceSquareMeters <= 0 ||
      (room.speedOfSoundMetersPerSecond ??
      1) <= 0)
  )
    return refuse(
      "room", "A positive volume, surface and speed of sound.",
      "same-room response needs a room with a positive volume, surface and speed of sound",
    );
  if (
    bands !== undefined &&
    (bands.length === 0 ||
      bands.some(({ hz, reverberationTimeSeconds }, i): boolean => hz <= (bands[i - 1]?.hz ?? 0) || reverberationTimeSeconds <= 0))
  )
    return refuse(
      "bands", "One or more bands of positive, rising frequencies and positive times.",
      "same-room response needs bands of rising frequencies with a positive reverberation time",
    );
  const { channels, sampleRate }: IAutoMovieApplyInteriorAcousticResponse.IProps = props;
  const freeSeconds: number = room === undefined
    ? FREE_TIME * reverberation
    : (4 * room.volumeCubicMeters) / (room.surfaceSquareMeters * (room.speedOfSoundMetersPerSecond ?? 343));
  const src: Float32Array<ArrayBufferLike> = props.samples;
  let first: number = 0;
  while (first < src.length && src[first] === 0) ++first;
  let last: number = src.length - 1;
  while (last > first && src[last] === 0) --last;
  const from: number = Math.floor(first / channels);
  const to: number = Math.floor(last / channels);
  const tails: readonly ILateTail[] = (bands?.map((band): number => band.reverberationTimeSeconds) ?? [reverberation])
    .map((seconds): ILateTail => tail(seconds, sampleRate, channels, freeSeconds));
  const output: Float32Array<ArrayBuffer> =
    new Float32Array(
      src.length + Math.max(...tails.map(({ frames }): number => frames)) * channels,
    );
  if (direct) output.set(src);
  if (first === src.length) return accept(output);
  if (bands === undefined) {
    tails[0]!.add(src, from, to, output, 1 / Math.sqrt(ratio));
    return accept(output);
  }
  const centres: readonly number[] = bands.map(({ hz }): number => hz);
  const heard: Float32Array<ArrayBuffer> = output.subarray(from * channels);
  const dry: readonly Float64Array[] = Array.from(
    { length: channels },
    (_, channel): Float64Array =>
      Float64Array.from(
        { length: to - from + 1 },
        (_sample, frame): number => src[(from + frame) * channels + channel]!,
      ),
  );
  for (const [index, { reverberationTimeSeconds }] of bands.entries()) {
    const parts: readonly Float64Array[] =
      dry.map((samples): Float64Array =>
        filterMinimumPhase(samples, bandShare(centres, index), sampleRate),
      );
    const length: number = parts[0]!.length;
    const part: Float32Array = new Float32Array(length * channels);
    for (const [channel, samples] of parts.entries())
      for (let frame: number = 0; frame < length; ++frame)
        part[frame * channels +
        channel] = samples[frame]!;
    // In a room of steady sound the diffuse energy is proportional to its time.
    tails[index]!.add(
      part,
      0,
      length - 1,
      heard,
      Math.sqrt(reverberationTimeSeconds / (reverberation * ratio)),
    );
  }
  return accept(output);
}
