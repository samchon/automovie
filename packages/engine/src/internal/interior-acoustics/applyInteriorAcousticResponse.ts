import type { IAutoMovieApplyInteriorAcousticResponse } from "@automovie/interface";

import { MAX_TAIL_SECONDS } from "./MAX_TAIL_SECONDS";
import { MAX_TAPS } from "./MAX_TAPS";
import { TAP_INTERVAL_SECONDS } from "./TAP_INTERVAL_SECONDS";

export function applyInteriorAcousticResponse(
  props: IAutoMovieApplyInteriorAcousticResponse.IProps,
): Float32Array<ArrayBufferLike> {
  if (props.channels <= 0)
    throw new Error("acoustic response channels must be positive");
  if (props.sampleRate <= 0)
    throw new Error("acoustic response sample rate must be positive");
  if (props.samples.length % props.channels !== 0)
    throw new Error("acoustic response PCM must contain complete frames");
  if (props.samples.length === 0)
    throw new Error("acoustic response PCM must not be empty");

  if (!props.response.success)
    throw new Error(
      `cannot mix ${props.response.value.type} room response: ${props.response.errors.map(({ reason }) => reason).join("; ")}`,
    );
  const response = props.response.value;
  if (response.type !== "available")
    throw new Error("A successful acoustic response needs consumable room parameters");
  if (response.path === "outdoor")
    return Float32Array.from(props.samples);
  if (response.path === "different-room") {
    const gain: number | null = response.transmissionGain;
    if (gain === null || gain < 0 || gain > 1)
      throw new Error(
        "different-room response needs a transmission gain in [0, 1]",
      );
    return Float32Array.from(
      props.samples,
      (sample: number): number => sample * gain,
    );
  }

  const reverberation: number | null = response.reverberationTimeSeconds;
  const ratio: number | null = response.directToDiffuseRatio;
  if (reverberation === null || reverberation <= 0)
    throw new Error("same-room response needs a positive reverberation time");
  if (ratio === null || ratio <= 0)
    throw new Error(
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
  const output: Float32Array<ArrayBuffer> = new Float32Array(
    props.samples.length + taps * interval * props.channels,
  );
  output.set(props.samples);
  const wetGain: number = Math.min(1, 1 / Math.sqrt(ratio));
  for (let tap: number = 1; tap <= taps; ++tap) {
    const seconds: number = (tap * interval) / props.sampleRate;
    const gain: number = wetGain * Math.pow(10, (-3 * seconds) / reverberation);
    const offset: number = tap * interval * props.channels;
    for (let index: number = 0; index < props.samples.length; ++index)
      output[index + offset] += props.samples[index]! * gain;
  }
  return output;
}
