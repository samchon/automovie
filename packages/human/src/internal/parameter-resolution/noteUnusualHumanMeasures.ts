import type {
  AutoMovieHumanSex,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
  IAutoMovieHumanSurveyPrior,
} from "@automovie/interface";

import { HUMAN_MEASURE_TABLE } from "../measure-estimate/HUMAN_MEASURE_TABLE";
import { humanParameterError } from "./humanParameterError";

/**
 * Name what lies outside of the adults whose measures the estimates come from: a measure
 * more than three standard deviations from the mean of its sex, and an age beyond the
 * survey's. The estimates still follow, along the same lines. A measure that would be
 * usual in another unit is said to be so.
 */
export function noteUnusualHumanMeasures(
  body: IAutoMovieHumanBodyAnatomy,
  prior: IAutoMovieHumanSurveyPrior | null,
  path: string = "$.body.anatomy",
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
  if (sex !== undefined)
    for (
      const [name, [mean, spread]] of
      Object.entries(HUMAN_MEASURE_TABLE[sex])
    ) {
      const value: unknown = body[name as keyof IAutoMovieHumanBodyAnatomy];
      if (typeof value !== "number" || Math.abs(value - mean!) <= 3 * spread!)
        continue;
      const unit: (typeof UNITS)[number] | undefined = UNITS.find((
        [, millimetres],
      ) =>
        Math.abs(value * millimetres - mean!) <= 3 * spread!);
      note(
        `${path}.${name}`,
        `a measure within three standard deviations of the mean ${mean} mm`,
        `The measure is taken as given. What was not measured is estimated beyond the surveyed adults.${
          unit === undefined ? "" : ` It would be usual in ${unit[0]}: ${value * unit[1]} mm.`}`,
        value,
      );
    }
  if (prior !== null && (prior.ageYears < YOUNGEST || prior.ageYears > OLDEST))
    note(
      "$.prior.ageYears",
      `an age from ${YOUNGEST} to ${OLDEST} years`,
      "The surveys measured adults. The missing measures are those of an adult of this size.",
      prior.ageYears,
    );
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
