import type { IAutoMovieCameraInspection } from "@automovie/interface";

/**
 * Classify delivery framing and the available occlusion evidence.
 *
 * An excluded projection has no occlusion grade. Pixel measurements use
 * nonnegative safe integer counts, with visible at most isolated. Zero
 * isolated pixels reports an absent target footprint. A finite limit in [0,
 * 1] grades the measured ratio. Valid sparse ray counts supply evidence when
 * pixel counts are unavailable or invalid.
 */
export function classifyCameraInspection(
  input: IAutoMovieCameraInspection,
): IAutoMovieCameraInspection.IResult {
  const { framing, pixels, witnesses, maxOcclusionRatio } = input;
  if (
    framing === "outside" ||
    framing === "before-near" ||
    framing === "past-far"
  )
    return { framing, occlusion: { status: "not-applicable" } };

  if (
    pixels !== undefined &&
    pixels.visible >= 0 &&
    pixels.visible <= pixels.isolated
  ) {
    if (pixels.isolated === 0)
      return { framing, occlusion: { status: "no-target-pixels" } };
    const ratio: number = (pixels.isolated - pixels.visible) / pixels.isolated;
    const status: "measured" | "within-limit" | "above-limit" =
      maxOcclusionRatio === undefined ||
      maxOcclusionRatio < 0 ||
      maxOcclusionRatio > 1
        ? "measured"
        : ratio > maxOcclusionRatio
          ? "above-limit"
          : "within-limit";
    return { framing, occlusion: { status, pixels, ratio } };
  }

  return {
    framing,
    occlusion:
      witnesses !== undefined &&
      witnesses.blocked >= 0 &&
      witnesses.clear >= 0 &&
      (witnesses.blocked > 0 || witnesses.clear > 0)
        ? { status: "witnesses", samples: witnesses }
        : { status: "unmeasured" },
  };
}
