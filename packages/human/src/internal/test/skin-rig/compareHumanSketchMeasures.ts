import type { IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_SKETCH_MEASURES } from "./HUMAN_SKETCH_MEASURES";
import type { failHumanSurveyCut } from "./failHumanSurveyCut";
import { humanApproximation } from "./humanApproximation";
import type { readHumanSkinMeasures } from "./readHumanSkinMeasures";

/**
 * Compare each triangulation with the same survey in millimetres.
 * A failed cut remains a failure and leaves the other diagonal measurable.
 * The two back tapes have their own checks because the wall of the head
 * inside the trunk would count in a section of the separate parts.
 */
export function compareHumanSketchMeasures(
  stated: Partial<IAutoMovieHumanBodyMeasures>, notes: readonly IAutoMovieConstructionDiagnostic[],
  measure: (flip: boolean) => Partial<ReturnType<typeof readHumanSkinMeasures>>,
): string[] {
  const errors: string[] = [];
  const readings = [false, true].map((flip) => {
    try {
      return measure(flip);
    } catch (error) {
      errors.push(`flip=${flip}: ${error instanceof Error ? error.message : String(error)}`);
      return error instanceof Error && "readings" in error
        ? (error as ReturnType<typeof failHumanSurveyCut>).readings : null;
    }
  });
  if (readings.every((reading) => reading === null)) return errors;
  for (const key of Object.keys(stated) as (keyof typeof stated)[]) {
    if (key === "sex" || key === "acrossBackShoulderWidth" || key === "backNeckToWaist") continue;
    const asked = stated[key];
    if (asked === undefined) continue;
    const values = readings.flatMap((read) => read === null ? [] : [read[key]]);
    if (!HUMAN_SKETCH_MEASURES.has(key) &&
      values.every((value) => typeof value === "string" && value.trim().length > 0)) continue;
    if (values.every((value) => typeof value === "number" && humanApproximation.size(value, asked))) continue;
    const deltas = readings.map((read) => {
      if (read === null) return "failed cut";
      const value = read[key];
      return typeof value === "number" ? value - asked : value ?? "missing";
    });
    const reports = notes.filter(({ detail }) => detail.includes(key)).map(({ detail }) => detail);
    errors.push(`${key} ${deltas.join(" / ")} mm ${reports.join(", ")}`.trimEnd());
  }
  return errors;
}
