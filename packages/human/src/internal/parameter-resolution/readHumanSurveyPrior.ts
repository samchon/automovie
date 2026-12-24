import type {
  IAutoMovieHumanError,
  IAutoMovieHumanSurveyPrior,
} from "@automovie/interface";

import { humanParameterError } from "./humanParameterError";
import { humanParameterExtraFields } from "./humanParameterExtraFields";

/** Capture the selected covariates once. Age and the mass descriptor are independent. */
export function readHumanSurveyPrior(
  input: unknown,
  external: boolean,
  errors: IAutoMovieHumanError[],
): IAutoMovieHumanSurveyPrior | null {
  const start: number = errors.length;
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    errors.push(
      humanParameterError(
        "syntax",
        "$.prior",
        "an object",
        "Invalid survey covariates.",
      ),
    );
    return null;
  }
  const source: Record<string, unknown> = input as Record<string, unknown>;
  const type: unknown = source.type;
  const age: unknown = source.ageYears;
  const known: boolean = type === "mass" || type === "bmi";
  if (!known)
    errors.push(humanParameterError("syntax", "$.prior.type", "mass or bmi", "Unknown survey method."));
  if (typeof age !== "number")
    errors.push(humanParameterError("syntax", "$.prior.ageYears", "a number", "Invalid survey age."));
  else if (!Number.isSafeInteger(age) || age < 0)
    errors.push(humanParameterError(
      "measurement", "$.prior.ageYears", "age in completed years", "Invalid survey age.", age,
    ));
  if (!known) return null;
  const key: "massKg" | "bmi" = type === "mass" ? "massKg" : "bmi";
  const magnitude: unknown = source[key];
  if (typeof magnitude !== "number")
    errors.push(humanParameterError("syntax", `$.prior.${key}`, "a number", "Invalid body mass input."));
  else if (!(magnitude > 0 && magnitude <= Number.MAX_VALUE))
    errors.push(humanParameterError(
      "measurement", `$.prior.${key}`, "positive mass or BMI", "Invalid body mass input.", magnitude,
    ));
  if (external)
    humanParameterExtraFields(source, { type: true, ageYears: true, [key]: true }, "$.prior", errors);
  if (
    errors.length !== start ||
    typeof age !== "number" ||
    typeof magnitude !== "number"
  )
    return null;
  const ageYears: number = age === 0 ? 0 : age;
  return type === "mass"
    ? { type, ageYears, massKg: magnitude }
    : { type: "bmi", ageYears, bmi: magnitude };
}
