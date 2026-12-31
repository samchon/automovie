import type {
  AutoMovieHumanSex,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
  IAutoMovieHumanSurveyPrior,
} from "@automovie/interface";

import { HUMAN_MEASURE_TABLE } from "../measure-estimate/HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "../measure-estimate/HumanMeasureName";
import { humanParameterError } from "./humanParameterError";

/**
 * Name what lies outside of the adults whose measures the estimates come from: a measure
 * more than three standard deviations from the mean of its sex, and an age beyond the
 * survey's. A build can also fall outside the skeletal fit at this stature
 * while its measurements separately lie within the population range.
 */
export function noteUnusualHumanMeasures(
  body: IAutoMovieHumanBodyAnatomy,
  prior: IAutoMovieHumanSurveyPrior | null,
  path: string = "$.body.anatomy",
  limits: Readonly<Partial<Record<HumanMeasureName, number>>> = {},
  massKg?: number,
): IAutoMovieHumanError[] {
  const sex: AutoMovieHumanSex | undefined = body.sex;
  const output: IAutoMovieHumanError[] = [];
  function note(
    at: string,
    expected: string,
    reason: string,
    value: number,
  ): void {
    output.push({
      ...humanParameterError("measurement", at, expected, reason, value),
      severity: "warning",
    });
  }
  // Admission keeps the observed fields in declaration order. Report
  // one finding per site, even when both support limits apply.
  if (sex !== undefined) {
    const table: (typeof HUMAN_MEASURE_TABLE)[AutoMovieHumanSex] = HUMAN_MEASURE_TABLE[sex];
    for (const [name, value] of Object.entries(body)) {
      if (typeof value !== "number" || !Object.hasOwn(table, name)) continue;
      const key: HumanMeasureName = name as HumanMeasureName;
      const [mean, spread] = table[key];
      const outside: boolean = Math.abs(value - mean!) > 3 * spread!;
      const limit: number | undefined = limits[key];
      if (!outside && limit === undefined) continue;
      const unit: (typeof UNITS)[number] | undefined = outside ? UNITS.find((
        [, millimetres],
      ) => Math.abs(value * millimetres - mean!) <= 3 * spread!) : undefined;
      note(
        `${path}.${name}`,
        outside ? `a measure within three standard deviations of the mean ${mean} mm`
          : "a measure within the skeletal survey range at this stature",
        `The measure is taken as given.${
          limit === undefined ? " What was not measured is estimated beyond the surveyed adults."
            : ` Its influence on inferred skeletal dimensions stops at ${limit} mm.`
        }${
          unit === undefined ? "" : ` It would be usual in ${unit[0]}: ${value * unit[1]} mm.`}`,
        value,
      );
    }
  }
  if (prior !== null && (prior.ageYears < YOUNGEST || prior.ageYears > OLDEST))
    note(
      "$.prior.ageYears",
      `an age from ${YOUNGEST} to ${OLDEST} years`,
      prior.ageYears < YOUNGEST
        ? body.stature === undefined
          ? "Growth estimates require a stated stature. Only the adult survey is available without it."
          : "Growth estimates use stature where a growth relation exists. The reported deviations describe the adult survey."
        : "The adult survey gives no separate calibration at this age.",
      prior.ageYears,
    );
  if (prior !== null && massKg !== undefined && limits.mass !== undefined) {
    note(
      prior.type === "mass" ? "$.prior.massKg" : "$.prior.bmi",
      "a build within the skeletal survey range",
      `The prior gives ${massKg} kg. Its influence on inferred skeletal dimensions stops at ${limits.mass} kg. The prior is unchanged.`,
      prior.type === "mass" ? prior.massKg : prior.bmi,
    );
  }
  return output;
}

/** Ages of ANSUR II, whose subjects have the widest range. */
const YOUNGEST: number = 17;
const OLDEST: number = 58;

/** Units that a caller may have meant in place of millimetres, and their length in millimetres. */
const UNITS: readonly (readonly [name: string, millimetres: number])[] = [
  ["metres", 1000],
  ["centimetres", 10],
  ["inches", 25.4],
];
