import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type {
  IAutoMovieApplyInteriorAcousticResponse,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { MAX_TAIL_SECONDS } from "./MAX_TAIL_SECONDS";
import { MAX_TAPS } from "./MAX_TAPS";
import { TAP_INTERVAL_SECONDS } from "./TAP_INTERVAL_SECONDS";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

export function applyInteriorAcousticResponse(
  props: IAutoMovieApplyInteriorAcousticResponse.IProps,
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
  const interval: number = Math.max(
    1,
    Math.round(TAP_INTERVAL_SECONDS * props.sampleRate),
  );
  const tail: number = Math.min(MAX_TAIL_SECONDS, reverberation);
  const taps: number = Math.min(
    MAX_TAPS,
    Math.floor((tail * props.sampleRate) / interval),
  );
  const src: Float32Array<ArrayBufferLike> = props.samples;
  const sampleCount: number = src.length;
  const output: Float32Array<ArrayBuffer> = new Float32Array(
    sampleCount + taps * interval * props.channels,
  );
  output.set(src);
  let firstNonzero: number = 0;
  while (firstNonzero < sampleCount && src[firstNonzero] === 0) ++firstNonzero;
  if (firstNonzero === sampleCount) return accept(output);
  let lastNonzero: number = sampleCount - 1;
  while (lastNonzero > firstNonzero && src[lastNonzero] === 0) --lastNonzero;
  const wetGain: number = Math.min(1, 1 / Math.sqrt(ratio));
  for (let tap: number = 1; tap <= taps; ++tap) {
    const seconds: number = (tap * interval) / props.sampleRate;
    const gain: number = wetGain *
      powBinary64(10, (-3 * seconds) / reverberation);
    const offset: number = tap * interval * props.channels;
    for (let index: number = firstNonzero; index <= lastNonzero; ++index)
      output[index + offset] = output[index + offset]! + src[index]! * gain;
  }
  return accept(output);
}
