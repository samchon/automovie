import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  IAutoMovieBodyMeasure,
  IAutoMovieHumanError,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootPlacesAnkle } from "../foot/foot-places/humanFootPlacesAnkle";
import { humanMassFromBmi } from "../measure-estimate/humanMassFromBmi";
import { HUMAN_PARAMETER_FIELDS } from "../parameter-resolution/HUMAN_PARAMETER_FIELDS";
import type { IHumanParameterMeasure } from "../parameter-resolution/IHumanParameterMeasure";
import type { IHumanParameterRange } from "../parameter-resolution/IHumanParameterRange";
import { estimateHumanBody } from "../parameter-resolution/estimateHumanBody";
import { humanParameterDomain } from "../parameter-resolution/humanParameterDomain";
import { humanParameterError } from "../parameter-resolution/humanParameterError";
import { HUMAN_MEASURES } from "./HUMAN_MEASURES";
import type { HumanMeasureOf } from "./HumanMeasureOf";
import type { IHumanMeasure } from "./IHumanMeasure";
import type { IHumanStandingPositions } from "./IHumanStandingPositions";
import type { humanMeasureInput } from "./humanMeasureInput";
import { humanMeasurePlaces } from "./humanMeasurePlaces";
import { humanObservationFrame } from "./humanObservationFrame";
import { withHumanWarnings } from "./withHumanWarnings";

/**
 * Read one measure of a person, in metres or kilograms, by its row in `HUMAN_MEASURES`.
 *
 * A number that its field does not admit counts as the nearest admitted one, or as not stated
 * where none lies near. The rest then answers: the prior for a tape, the other side for a pair.
 * A warning names it. Only a measure that nothing gives has no value.
 */
export function humanBodyMeasure(
  input: ReturnType<typeof humanMeasureInput> | IStanding,
): Result<number> {
  const errors: Errors = [];
  const warnings: Errors = [];
  switch (input.type) {
    case "standing":
      return checked(
        input.name,
        standing(HUMAN_MEASURES[input.name], input.positions),
        errors,
      );
    case "joint": {
      const measure: IHumanMeasure.IJoint = HUMAN_MEASURES[input.name];
      const centres: Map<Joint, Point> = new Map();
      const tips: Map<Joint, Point> = new Map();
      for (const { joint, tip } of humanMeasurePlaces(measure)) {
        const rows = input.stations.filter((row) => row.joint === joint);
        const item = rows[0];
        const frame = item && humanObservationFrame(item.frame);
        const point = item?.point;
        if (rows.length !== 1 || !item?.source.trim() || !frame || !point ||
            !(AutoMovieGeometryMath.hypot(point.x, point.y, point.z) <
              Infinity)) {
          const datum: string = tip ? "endpoint" : "centre";
          errors.push(
            humanParameterError(
              "constraint",
              "$.observations",
              `one attributed T ${datum} for ${joint}`,
              `Missing, ambiguous or invalid ${joint} ${datum}.`,
            ),
          );
        } else (tip ? tips : centres).set(joint, frame.point(point));
      }
      if (errors.length) return { success: false, value: null, errors };
      return checked(input.name, standing(measure, { centres, tips }), errors);
    }
    case "tape": {
      const { field: key, reading }: IHumanMeasure.ITape = HUMAN_MEASURES[input.name];
      const { [key]: stated, ...others } = input.anatomy;
      const direct: number | undefined = admit(
        stated,
        HUMAN_PARAMETER_FIELDS.body.fields.anatomy.fields[key],
        "$.body.anatomy." + key,
        warnings,
      );
      if (direct !== undefined)
        return withHumanWarnings(warnings, checked(input.name, metres(reading, direct), errors));
      let reason: string = "No survey prior.";
      if (input.prior) {
        warnings.push(...disagreement(input.massKg, input.prior));
        const result = estimateHumanBody(others, input.prior, undefined, key);
        const prediction = result.value.inferred[0];
        if (!result.success && prediction)
          for (const error of result.errors)
            warnings.push({ ...error, severity: "warning" });
        if (result.warnings) warnings.push(...result.warnings);
        if (prediction)
          return withHumanWarnings(warnings, checked(input.name, metres(reading, prediction.value), errors));
        if (!result.success)
          return withHumanWarnings(warnings, { success: false, value: null, errors: result.errors });
        reason = result.value.missing[0]!.reason;
      }
      errors.push(
        humanParameterError("constraint", "$.body.anatomy." + key, key, reason),
      );
      return withHumanWarnings(warnings, {
        success: false,
        value: null,
        errors,
      });
    }
    case "head": {
      const { field, reading }: IHumanMeasure.IHead = HUMAN_MEASURES[input.name];
      const path: string = "$.parameters.head." + field;
      const value: number | undefined =
        admit(
          input.value,
          HUMAN_PARAMETER_FIELDS.head.fields[field],
          path,
          warnings,
        );
      return withHumanWarnings(
        warnings,
        value === undefined
          ? {
              success: false,
              value: null,
              errors: [
                humanParameterError(
                  "constraint",
                  path,
                  field,
                  "Missing measurement.",
                ),
              ],
            }
          : checked(input.name, metres(reading, value), errors),
      );
    }
    case "mass": {
      const stature: number | undefined =
        admit(
          input.stature,
          HUMAN_PARAMETER_FIELDS.body.fields.anatomy.fields.stature,
          "$.body.anatomy.stature",
          warnings,
        );
      const mass = bodyMass(input.massKg, input.prior, stature, errors);
      const result: Result<number> = errors.length
        ? { success: false, value: null, errors }
        : { success: true, value: mass! };
      return withHumanWarnings(
        [...warnings, ...disagreement(input.massKg, input.prior)],
        result,
      );
    }
    case "pair": {
      const row: IHumanMeasure.IPair = HUMAN_MEASURES[input.name];
      const mm: number | undefined = paired(row, input, warnings);
      return withHumanWarnings(
        warnings,
        mm === undefined
          ? {
              success: false,
              value: null,
              errors: [
                humanParameterError(
                  "constraint",
                  `$.parameters.extremities.${row.part}`,
                  row.field,
                  "Neither side is measured.",
                ),
              ],
            }
          : checked(input.name, metres(row.reading, mm), errors),
      );
    }
  }
}
type Joint = AutoMovieHumanJointName;
type Point = IAutoMovieVector3;
type Result<T> = IAutoMovieResult<T, IAutoMovieHumanError, null>;

type Errors = IAutoMovieHumanError[];

interface IStanding {
  readonly type: "standing";
  readonly name: HumanMeasureOf<"joint">;
  readonly positions: IHumanStandingPositions;
}

/** The mean over the paths of one measure. */
function standing(
  { paths, reading, tip }: IHumanMeasure.IJoint,
  { centres, tips }: IHumanStandingPositions,
): number {
  let sum: number = 0;
  for (const path of paths) {
    const points: readonly Point[] = path.map((joint, index) =>
      (tip && index === path.length - 1 ? tips : centres).get(joint)!);
    if (reading === "height") {
      sum += points[0]!.y;
      continue;
    }
    let length: number = 0;
    for (let i: number = 1; i < points.length; ++i) {
      const a: Point = points[i - 1]!;
      const b: Point = points[i]!;
      length += AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    }
    sum += reading === "half" ? length / 2 : length;
  }
  return sum / paths.length;
}

/** A stated number as its field admits it, or `undefined` where nothing usable is stated. */
function admit(
  value: number | undefined,
  rule: IHumanParameterRange | IHumanParameterMeasure,
  path: string,
  warnings: Errors,
): number | undefined {
  if (value === undefined) return undefined;
  const { admits, expected, nearest }: ReturnType<typeof humanParameterDomain> = humanParameterDomain(
    rule,
  );
  if (admits(value)) return value;
  const near: number | undefined = nearest(value);
  warnings.push({
    ...humanParameterError("measurement", path, expected,
      near === undefined
        ? "Observation outside its declared domain. It counts as not stated."
        : `Observation outside its declared domain. It counts as ${near}.`, value),
    severity: "warning",
  });
  return near;
}

/** What a prior says against a stated weight. The weight counts as the mass, and the prior still predicts the body. */
function disagreement(
  mass: number | undefined,
  prior: IAutoMovieHumanSurveyPrior | undefined,
): Errors {
  if (
    mass === undefined ||
    !prior ||
    prior.type === "mass" && prior.massKg === mass
  )
    return [];
  return [{
    ...humanParameterError("constraint", "$.massKg", "a prior of the same weight",
      `The stated weight of ${mass} kg counts beside a prior of ${prior.type === "mass" ? `${prior.massKg} kg` : `a body mass index of ${prior.bmi}`}.`),
    severity: "warning",
  }];
}

function bodyMass(
  massKg: number | undefined, prior: IAutoMovieHumanSurveyPrior | undefined,
  statureMm: number | undefined, errors: Errors,
): number | undefined {
  const mass: number | undefined = massKg ?? (prior?.type === "bmi"
    ? statureMm === undefined ? undefined : humanMassFromBmi(prior.bmi, statureMm) : prior?.massKg);
  if (mass === undefined || !(mass > 0 && mass < Infinity))
    errors.push(humanParameterError("constraint", "$.massKg", "a positive mass in kg or a survey prior", "Missing or invalid mass."));
  return mass;
}

function metres(reading: IHumanMeasure.Reading, mm: number): number {
  switch (reading) {
    case "length":
      return mm / 1000;
    case "radius":
      return mm / 1000 / (2 * Math.PI);
    case "ankle":
      return humanFootPlacesAnkle(mm) / 1000;
  }
}

/** The mean of two sides, or the one side that is measured. */
function paired(
  row: IHumanMeasure.IPair,
  value: { readonly left: number | undefined; readonly right: number | undefined },
  warnings: Errors,
): number | undefined {
  const { hands, feet } = HUMAN_PARAMETER_FIELDS.extremities.fields;
  const sides: number[] = [];
  for (const side of ["left", "right"] as const) {
    const path: string = `$.parameters.extremities.${row.part}.${side}.${row.field}`;
    const one: number | undefined = value[side];
    if (one === undefined)
      warnings.push({
        ...humanParameterError("constraint", path, row.field, "Missing sided measurement. The other side counts for both."),
        severity: "warning",
      });
    const own: number | undefined = admit(
      one,
      row.part === "hands"
        ? hands.fields[side].fields[row.field]
        : feet.fields[side].fields[row.field],
      path,
      warnings,
    );
    if (own !== undefined) sides.push(own);
  }
  return sides.length === 0
    ? undefined
    : sides.reduce((sum, one) => sum + one, 0) / sides.length;
}

function checked(
  name: keyof IAutoMovieBodyMeasure,
  value: number,
  errors: Errors,
): Result<number> {
  if (!errors.length && !(value > 0 && value < Infinity))
    errors.push(humanParameterError("measurement", "$.measure." + name, "a positive finite measure", "Invalid standing dimensions.", value));
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value };
}
