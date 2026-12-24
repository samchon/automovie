import type {
  AutoMovieHumanJointName,
  IAutoMovieBodyMeasure,
  IAutoMovieHumanError,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootPlacesAnkle } from "../foot/foot-places/humanFootPlacesAnkle";
import { HUMAN_PARAMETER_FIELDS } from "../parameter-resolution/HUMAN_PARAMETER_FIELDS";
import type { IHumanParameterMeasure } from "../parameter-resolution/IHumanParameterMeasure";
import type { IHumanParameterRange } from "../parameter-resolution/IHumanParameterRange";
import { estimateHumanBody } from "../parameter-resolution/estimateHumanBody";
import { humanParameterDomain } from "../parameter-resolution/humanParameterDomain";
import { humanParameterError } from "../parameter-resolution/humanParameterError";
import { STATIONS } from "./STATIONS";
import { TAPES } from "./TAPES";
import type { humanMeasureInput } from "./humanMeasureInput";
import { humanObservationFrame } from "./humanObservationFrame";
import { withHumanWarnings } from "./withHumanWarnings";

export function humanBodyMeasure(
  input: ReturnType<typeof humanMeasureInput> | IStanding,
): Result<number> {
  const errors: Errors = [];
  switch (input.type) {
    case "standing":
      return checked(input.name, standing(input.name, input.positions), errors);
    case "joint": {
      const positions: Map<Joint, Point> = new Map();
      for (const joint of STATIONS[input.name]) {
        const rows = input.stations.filter((row) => row.joint === joint);
        const item = rows[0];
        const frame = item && humanObservationFrame(item.frame);
        const point = item?.point;
        if (rows.length !== 1 || !item?.source.trim() || !frame || !point ||
            !Number.isFinite(Math.hypot(point.x, point.y, point.z))) {
          const datum: string = joint.endsWith("Distal")
            ? "endpoint"
            : "centre";
          errors.push(
            humanParameterError(
              "constraint",
              "$.observations",
              `one attributed T ${datum} for ${joint}`,
              `Missing, ambiguous or invalid ${joint} ${datum}.`,
            ),
          );
        } else positions.set(joint, frame.point(point));
      }
      if (errors.length) return { success: false, value: null, errors };
      return checked(input.name, standing(input.name, positions), errors);
    }
    case "tape": {
      const key = TAPES[input.name];
      const direct: number | undefined = input.anatomy[key];
      if (direct !== undefined) {
        admit(
          direct,
          HUMAN_PARAMETER_FIELDS.body.fields.anatomy.fields[key],
          "$.body.anatomy." + key,
          errors,
        );
        return checked(input.name, dimension(input.name, direct), errors);
      }
      let reason: string = "No survey prior.";
      if (input.prior) {
        const warnings: Errors = disagreement(input.massKg, input.prior);
        const result = estimateHumanBody(
          input.anatomy,
          input.prior,
          undefined,
          key,
        );
        warnings.push(...(result.success ? (result.warnings ?? []) : result.errors).map((
          error,
        ): IAutoMovieHumanError => ({ ...error, severity: "warning" })));
        const prediction = result.value.inferred[0];
        if (prediction)
          return withHumanWarnings(warnings, checked(input.name, dimension(input.name, prediction.value), errors));
        if (!result.success)
          return { success: false, value: null, errors: [...errors, ...result.errors] };
        reason = result.value.missing[0]!.reason;
      }
      errors.push(
        humanParameterError("constraint", "$.body.anatomy." + key, key, reason),
      );
      return { success: false, value: null, errors };
    }
    case "headRadius":
      if (input.circumference === undefined)
        return { success: false, value: null, errors: [humanParameterError("constraint",
          "$.parameters.head.circumference", "circumference", "Missing measurement.")] };
      admit(
        input.circumference,
        HUMAN_PARAMETER_FIELDS.head.fields.circumference,
        "$.parameters.head.circumference",
        errors,
      );
      return checked(input.type, radius(input.circumference), errors);
    case "mass": {
      if (input.stature !== undefined)
        admit(input.stature, HUMAN_PARAMETER_FIELDS.body.fields.anatomy.fields.stature, "$.body.anatomy.stature", errors);
      const mass = bodyMass(input.massKg, input.prior, input.stature, errors);
      const result: Result<number> = errors.length
        ? { success: false, value: null, errors }
        : { success: true, value: mass! };
      return withHumanWarnings(disagreement(input.massKg, input.prior), result);
    }
    case "pair": {
      const mm = paired(input.name, input.left, input.right, errors);
      return checked(
        input.name,
        (input.name === "heel" ? humanFootPlacesAnkle(mm) : mm) / 1000,
        errors,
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
  readonly name: keyof typeof STATIONS;
  readonly positions: ReadonlyMap<Joint, Point>;
}

// Winter, Biomechanics and Motor Control of Human Movement, 4th ed., ch. 4.
// Both requests use the same T stations. The middle distal datum is its tip.
function standing(
  name: keyof typeof STATIONS,
  positions: ReadonlyMap<Joint, Point>,
): number {
  const joints: readonly Joint[] = STATIONS[name];
  function point(index: number): Point {
    return positions.get(joints[index]!)!;
  }
  function span(index: number): number {
    const a: Point = point(index);
    const b: Point = point(index + 1);
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  }
  if (joints.length === 1) return point(0).y;
  if (joints.length === 4) return (span(0) + span(2)) / 2;
  if (name === "hipHalfWidth" || name === "shoulderHalfWidth")
    return span(0) /
    2;
  return (point(0).y + point(1).y) / 2;
}

function admit(
  value: number,
  rule: IHumanParameterRange | IHumanParameterMeasure,
  path: string,
  errors: Errors,
): void {
  const { admits, expected }: ReturnType<typeof humanParameterDomain> = humanParameterDomain(rule);
  if (!admits(value))
    errors.push(humanParameterError("measurement", path, expected, "Observation outside its declared domain.", value));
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
  const height: number | undefined = statureMm === undefined
    ? undefined
    : statureMm / 1000;
  const mass: number | undefined = massKg ?? (prior?.type === "bmi"
    ? height === undefined ? undefined : prior.bmi * height * height : prior?.massKg);
  if (mass === undefined || !(mass > 0 && Number.isFinite(mass)))
    errors.push(humanParameterError("constraint", "$.massKg", "a positive mass in kg or a survey prior", "Missing or invalid mass."));
  return mass;
}

function radius(circumference: number): number {
  return circumference / 1000 / (2 * Math.PI);
}

function dimension(name: keyof typeof TAPES, mm: number): number {
  return name.endsWith("Radius") ? radius(mm) : mm / 1000;
}

function paired(
  name: "handBreadth" | "footBreadth" | "footLength" | "heel",
  left: number | undefined, right: number | undefined, errors: Errors,
): number {
  const key = name === "heel" ? "footLength" : name;
  const fields = HUMAN_PARAMETER_FIELDS.extremities.fields;
  for (const side of ["left", "right"] as const) {
    const value: number | undefined = side === "left" ? left : right;
    const path: string = `$.parameters.extremities.${key === "handBreadth" ? "hands" : "feet"}.${side}.${key}`;
    if (value === undefined)
      errors.push(humanParameterError("constraint", path, key, "Missing sided measurement."));
    else admit(value, key === "handBreadth" ? fields.hands.fields[side].fields[key]
      : fields.feet.fields[side].fields[key], path, errors);
  }
  if (left === undefined || right === undefined) return Number.NaN;
  return (left + right) / 2;
}

function checked(
  name: keyof IAutoMovieBodyMeasure,
  value: number,
  errors: Errors,
): Result<number> {
  if (!errors.length && !(value > 0 && Number.isFinite(value)))
    errors.push(humanParameterError("measurement", "$.measure." + name, "a positive finite measure", "Invalid standing dimensions.", value));
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value };
}
