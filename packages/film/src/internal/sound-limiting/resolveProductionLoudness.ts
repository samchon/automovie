import { AutoMovieGeometryEbuR128Loudness } from "@automovie/geometry";
import type {
  IAutoMovieLoudnessIntent,
  IAutoMovieRenderedProductionSound,
} from "@automovie/interface";

import { TRUE_PEAK_LIMITER } from "./TRUE_PEAK_LIMITER";

/**
 * Resolve the loudness targets a mix applies.
 *
 * The targets are the production's intent when it declares one, otherwise
 * `AutoMovieGeometryEbuR128Loudness`. The dialogue target is the intent's
 * `dialogueLufs` when present, otherwise its `integratedLufs`. The limiter
 * ceiling is `maximumTruePeakDbtp` less the limiter margin that the intent
 * declares, otherwise `TRUE_PEAK_LIMITER.ceilingMarginDb`.
 *
 * @param intent The production's declared loudness intent, if any.
 * @returns The applied targets, their source, the dialogue target and the
 *   ceiling.
 * @throws When a declared intent misses a required value, has a negative
 *   tolerance or declares a limiter value outside its range, naming the field.
 */
export function resolveProductionLoudness(
  intent: IAutoMovieLoudnessIntent | undefined,
): Pick<
  IAutoMovieRenderedProductionSound.ILoudness,
  "intent" | "source" | "dialogueLufs" | "ceilingDbtp"
> {
  const applied: IAutoMovieLoudnessIntent = intent ?? {
    ...AutoMovieGeometryEbuR128Loudness,
  };
  for (const field of [
    "integratedLufs",
    "toleranceLu",
    "maximumTruePeakDbtp",
    "dialogueLufs",
  ] as const) {
    const value: number | undefined = applied[field];
    if (
      (value !== undefined || field !== "dialogueLufs") &&
      (value === undefined || (field === "toleranceLu" && value < 0))
    )
      throw new Error(
        `The loudness intent's ${field} must be a${field === "toleranceLu" ? " nonnegative" : ""} number, not ${String(value)}.`,
      );
  }
  const limiter: IAutoMovieLoudnessIntent.ILimiter = applied.limiter ?? {};
  for (const field of [
    "marginDb",
    "attackSeconds",
    "releaseSeconds",
  ] as const) {
    const value: number | undefined = limiter[field];
    if (
      value !== undefined &&
      (value < 0 ||
      (field === "releaseSeconds" &&
      value === 0))
    )
      throw new Error(
        `The loudness intent's limiter.${field} must be ${field === "releaseSeconds" ? "positive" : "nonnegative"}, not ${value}.`,
      );
  }
  return {
    intent: structuredClone(applied),
    source: intent === undefined ? "ebu-r128-default" : "declared",
    dialogueLufs: applied.dialogueLufs ?? applied.integratedLufs,
    ceilingDbtp:
      applied.maximumTruePeakDbtp -
      (limiter.marginDb ?? TRUE_PEAK_LIMITER.ceilingMarginDb),
  };
}
