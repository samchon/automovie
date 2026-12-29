import type {
  IAutoMovieApplyInteriorAcousticResponse,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import type { ILateTail } from "./ILateTail";
import { acousticResponseFinding } from "./acousticResponseFinding";
import { applyTransmissionBands } from "./applyTransmissionBands";
import { meanFreeSeconds } from "./meanFreeSeconds";
import { prepareLateTail } from "./prepareLateTail";

/**
 * Give a dry sound the response of its room.
 *
 * Outdoors it stays as it is, and from another room it comes at the declared
 * gain. In the listener's room the late reverberation follows the direct sound,
 * with the direct energy over the declared ratio, until it is 60 dB down.
 *
 * A response that names an impossible value leaves the sound dry.
 */
export function applyInteriorAcousticResponse(
  { channels, sampleRate, samples, response }: IAutoMovieApplyInteriorAcousticResponse.IProps,
): IAutoMovieResult<Float32Array<ArrayBufferLike>, IAutoMovieConstraintError> {
  if (!Number.isSafeInteger(channels) || channels <= 0)
    throw new Error("acoustic response channels must be positive integers");
  if (sampleRate <= 0)
    throw new Error("acoustic response sample rate must be positive");
  if (samples.length % channels !== 0)
    throw new Error("acoustic response PCM must contain complete frames");
  if (samples.length === 0)
    throw new Error("acoustic response PCM must not be empty");

  if (!response.success) return { ...response, value: samples.slice() };
  const advice: { readonly warnings?: readonly IAutoMovieConstraintError[] } = response.warnings?.length
    ? { warnings: response.warnings }
    : {};
  const fault: IAutoMovieConstraintError | null = acousticResponseFinding(
    response.value,
  );
  if (fault)
    return { success: false, value: samples.slice(), errors: [fault], ...advice };
  const {
    path,
    transmissionGain,
    transmissionBands,
    reverberationTimeSeconds,
    directToDiffuseRatio,
    room,
    bands,
  } = response.value;
  if (path === "outdoor")
    return { success: true, value: samples.slice(), ...advice };
  if (path === "different-room") {
    const transmitted: Float32Array =
      transmissionBands !== undefined && transmissionBands.length > 0
        ? applyTransmissionBands(
            samples instanceof Float32Array ? samples : Float32Array.from(samples),
            channels,
            sampleRate,
            transmissionBands,
          )
        : samples.map((sample): number => sample * transmissionGain!);
    return { success: true, value: transmitted, ...advice };
  }

  const seconds: number = reverberationTimeSeconds!;
  const tail: ILateTail = prepareLateTail(
    seconds,
    bands,
    sampleRate,
    channels,
    meanFreeSeconds(room, seconds),
  );
  const length = samples.length + tail.frames * channels;
  if (!Number.isSafeInteger(length))
    return {
      success: false, value: samples.slice(), ...advice,
      errors: [productionSoundFinding(
        "range", "$input.response.value", response.value, "An addressable number of PCM samples.",
        "The room's delays and decay exceed the sample index range. The sound stays dry.",
        "Shorten the response or lower the sample rate.",
      )],
    };
  const output: Float32Array<ArrayBuffer> = new Float32Array(length);
  output.set(samples);
  tail.add(
    samples,
    0,
    samples.length / channels - 1,
    output,
    1 / Math.sqrt(directToDiffuseRatio!),
  );
  return { success: true, value: output, ...advice };
}
