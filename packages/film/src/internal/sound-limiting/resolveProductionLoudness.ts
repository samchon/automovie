import { AutoMovieGeometryEbuR128Loudness } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieLoudnessIntent,
  IAutoMovieRenderedProductionSound,
} from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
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
 * A tolerance or a limiter value outside its range is told and replaced by the one that
 * counts where the intent states none.
 *
 * @param intent The production's declared loudness intent, if any.
 * @param errors Takes a finding for each value that was replaced.
 * @returns The applied targets, their source, the dialogue target and the
 *   ceiling.
 */
export function resolveProductionLoudness(
  intent: IAutoMovieLoudnessIntent | undefined,
  errors: IAutoMovieConstraintError[],
): Pick<
  IAutoMovieRenderedProductionSound.ILoudness,
  "intent" | "source" | "dialogueLufs" | "ceilingDbtp"
> {
  const applied: IAutoMovieLoudnessIntent = structuredClone(
    intent ?? AutoMovieGeometryEbuR128Loudness,
  );
  function refuse(
    field: string,
    value: number,
    expected: string,
    instead: number,
  ): void {
    errors.push(productionSoundFinding(
      "range", `$input.loudness.${field}`, value, expected,
      `The loudness intent's ${field} is ${value}, so ${instead} counts instead.`,
      "State a value in the range, or leave the field out.",
    ));
  }
  if (applied.toleranceLu < 0) {
    const { toleranceLu }: IAutoMovieLoudnessIntent = AutoMovieGeometryEbuR128Loudness;
    refuse(
      "toleranceLu",
      applied.toleranceLu,
      "A nonnegative number of LU",
      toleranceLu,
    );
    applied.toleranceLu = toleranceLu;
  }
  for (const [field, instead] of [
    ["marginDb", TRUE_PEAK_LIMITER.ceilingMarginDb],
    ["attackSeconds", TRUE_PEAK_LIMITER.lookAheadSeconds],
    ["releaseSeconds", TRUE_PEAK_LIMITER.releaseSeconds],
  ] as const) {
    const value: number | undefined = applied.limiter?.[field];
    if (
      value === undefined ||
      value > 0 ||
      (value === 0 &&
      field !== "releaseSeconds")
    )
      continue;
    refuse(
      `limiter.${field}`,
      value,
      field === "releaseSeconds" ? "A positive number" : "A nonnegative number",
      instead,
    );
    const { [field]: _, ...limiter } = applied.limiter!;
    applied.limiter = limiter;
  }
  return {
    intent: applied,
    source: intent === undefined ? "ebu-r128-default" : "declared",
    dialogueLufs: applied.dialogueLufs ?? applied.integratedLufs,
    ceilingDbtp:
      applied.maximumTruePeakDbtp -
      (applied.limiter?.marginDb ?? TRUE_PEAK_LIMITER.ceilingMarginDb),
  };
}
