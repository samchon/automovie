import type {
  IAutoMovieConstraintError,
  IAutoMovieProductionAcousticResponse,
} from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";

/** Name the first value of a response that no sound can be made from, or null. */
export function acousticResponseFinding(
  response: IAutoMovieProductionAcousticResponse.IAvailable,
): IAutoMovieConstraintError | null {
  const {
    path,
    transmissionGain,
    transmissionBands,
    reverberationTimeSeconds,
    directToDiffuseRatio,
    room,
    bands,
  } = response;
  function finding(
    field:
      | "transmissionGain"
      | "transmissionBands"
      | "reverberationTimeSeconds"
      | "directToDiffuseRatio"
      | "room"
      | "bands",
    expected: string,
    reason: string,
  ): IAutoMovieConstraintError {
    return productionSoundFinding(
      "range",
      `$input.response.value.${field}`,
      response[field],
      expected,
      reason,
      "Supply the measured room parameter for the selected response path.",
    );
  }
  if (path === "outdoor") return null;
  if (path === "different-room") {
    if (
      transmissionGain === null ||
      !(transmissionGain >= 0) ||
      transmissionGain > 1
    ) {
      return finding(
        "transmissionGain",
        "A finite gain in [0, 1].",
        "different-room response needs a transmission gain in [0, 1]",
      );
    }
    if (
      transmissionBands !== undefined &&
      (!transmissionBands.length ||
        transmissionBands.some(
          (band, i): boolean =>
            !(band.hz > (transmissionBands[i - 1]?.hz ?? 0)) ||
            band.hz === Infinity ||
            !(band.gain >= 0) ||
            band.gain > 1,
        ))
    ) {
      return finding(
        "transmissionBands",
        "One or more bands of positive, rising frequencies and gains in [0, 1].",
        "different-room transmission bands need rising positive frequencies and gains in [0, 1]",
      );
    }
    return null;
  }
  if (reverberationTimeSeconds === null || reverberationTimeSeconds <= 0)
    return finding("reverberationTimeSeconds", "A positive duration.", "same-room response needs a positive reverberation time");
  if (directToDiffuseRatio === null || directToDiffuseRatio <= 0)
    return finding("directToDiffuseRatio", "A positive energy ratio.", "same-room response needs a positive direct-to-diffuse ratio");
  if (
    room &&
    (room.volumeCubicMeters <= 0 ||
    room.surfaceSquareMeters <= 0 ||
    (room.speedOfSoundMetersPerSecond ??
    1) <= 0)
  )
    return finding("room", "A positive volume, surface and speed of sound.",
      "same-room response needs a room with a positive volume, surface and speed of sound");
  if (bands && (!bands.length || bands.some((band, i): boolean =>
    band.hz <= (bands[i - 1]?.hz ?? 0) || band.reverberationTimeSeconds <= 0)))
    return finding("bands", "One or more bands of positive, rising frequencies and positive times.",
      "same-room response needs bands of rising frequencies with a positive reverberation time");
  return null;
}
