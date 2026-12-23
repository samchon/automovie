import type {
  IAutoMovieApplyInteriorAcousticResponse,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { prepareLateTail } from "./prepareLateTail";

/**
 * Give a dry sound the response of its room.
 *
 * In the listener's room the late reverberation follows the direct sound, with
 * the direct energy over the declared ratio, until it is 60 dB down. `tail` lets
 * a caller keep the prepared network of a room for its other sounds.
 */
export function applyInteriorAcousticResponse(
  props: IAutoMovieApplyInteriorAcousticResponse.IProps,
  tail: typeof prepareLateTail = prepareLateTail,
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
    field: "transmissionGain" | "reverberationTimeSeconds" | "directToDiffuseRatio",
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
  if (response.path === "outdoor")
    return accept(props.samples.slice());
  if (response.path === "different-room") {
    const gain: number | null = response.transmissionGain;
    if (gain !== null && gain >= 0 && gain <= 1) {
      const src: Float32Array<ArrayBufferLike> = props.samples;
      const scaled: Float32Array<ArrayBuffer> = new Float32Array(src.length);
      for (let i: number = 0; i < src.length; ++i) scaled[i] = src[i]! * gain;
      return accept(scaled);
    }
    return refuse(
      "transmissionGain", "A finite gain in [0, 1].",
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
  const src: Float32Array<ArrayBufferLike> = props.samples;
  let first: number = 0;
  while (first < src.length && src[first] === 0) ++first;
  let last: number = src.length - 1;
  while (last > first && src[last] === 0) --last;
  const { frames, add } = tail(reverberation, props.sampleRate, props.channels);
  const output: Float32Array<ArrayBuffer> = new Float32Array(src.length + frames * props.channels);
  output.set(src);
  if (first < src.length)
    add(src, Math.floor(first / props.channels), Math.floor(last / props.channels), output, 1 / Math.sqrt(ratio));
  return accept(output);
}
