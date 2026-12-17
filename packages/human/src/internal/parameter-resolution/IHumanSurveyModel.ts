/** Survey field and sex-specific regressions in mm, with held-out uncertainties. */
export interface IHumanSurveyModel {
  readonly survey: "ANSUR 1988" | "ANSUR II";
  readonly column: string;
  readonly female: readonly [number, number, number, number, number];
  readonly male: readonly [number, number, number, number, number];
}
