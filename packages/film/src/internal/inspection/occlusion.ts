import type {
  IAutoMovieCameraInspection,
  IAutoMovieCompilerFilm,
} from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";

export function occlusion(
  input: IAutoMovieCameraInspection,
): ReturnType<IAutoMovieCompilerFilm["occlusion"]> {
  const { framing } = input;
  if (
    framing === "outside" ||
    framing === "before-near" ||
    framing === "past-far"
  )
    return { success: true, value: { status: "not-applicable" } };
  const limit: number | undefined = input.maxOcclusionRatio;
  if (limit !== undefined && (limit < 0 || limit > 1))
    return refuse("film.occlusion", "presentation", ["maxOcclusionRatio"], limit, "An inclusive unit fraction",
      "The occlusion threshold is invalid.", "Specify a fraction from zero through one.");
  const { pixels } = input;
  if (!pixels) {
    const { witnesses } = input;
    if (!witnesses) return { success: true, value: { status: "unmeasured" } };
    if (![witnesses.clear, witnesses.blocked, witnesses.uncertain ?? 0].every(
      (count: number): boolean => Number.isSafeInteger(count) && count >= 0))
      return refuse("film.occlusion", "presentation", ["witnesses"], witnesses, "Nonnegative integer ray counts",
        "Invalid witness count.", "Report counts from the actual visibility rays.");
    return { success: true, value: { status: "witnesses", samples: structuredClone(witnesses) } };
  }
  const { isolated, visible } = pixels;
  if (
    !(Number.isSafeInteger(isolated) &&
    Number.isSafeInteger(visible) &&
    visible >= 0 &&
    visible <= isolated)
  )
    return refuse("film.occlusion", "presentation", ["pixels"], pixels, "A visible subset of isolated pixels",
      "The observation has inconsistent pixel counts.", "Measure both images in the same raster.");
  if (!isolated)
    return { success: true, value: { status: "no-target-pixels" } };
  const ratio: number = (isolated - visible) / isolated;
  return {
    success: true,
    value: {
      pixels: { isolated, visible },
      ratio,
      status: limit === undefined
        ? "measured"
        : ratio > limit
          ? "above-limit"
          : "within-limit",
    },
  };
}
