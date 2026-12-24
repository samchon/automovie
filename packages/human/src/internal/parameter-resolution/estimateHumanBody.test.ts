import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import type { IAutoMovieHumanBodyAnatomy, IAutoMovieHumanError } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import { HUMAN_SURVEY_MODELS } from "./HUMAN_SURVEY_MODELS";
import { HUMAN_SURVEY_SUPPORT } from "./HUMAN_SURVEY_SUPPORT";
import type { IHumanParameterRule } from "./IHumanParameterRule";
import type { IHumanSurveyModel } from "./IHumanSurveyModel";
import type { IHumanSurveySupport } from "./IHumanSurveySupport";

/** Read a predicted site without erasing the distinction from observations. */
function prediction(
  estimate: AutoMovieHumanParameters.IBodyEstimate,
  key: AutoMovieHumanParameters.IPrediction["key"],
): number | undefined {
  return estimate.inferred.find((item: AutoMovieHumanParameters.IPrediction): boolean => item.key === key)?.value;
}

test("the conditional fit recovers the published cohort means at the cohort centres", (): void => {
  // Independently sum integer survey columns before converting mass to kg.
  // Least squares with an intercept passes through the sample centroid.
  // The tolerance is in mm and covers the ordering of binary64 summation.
  for (const [sex, rows, stature, mass, key, sum] of [
    ["female", 1986, 3234148, 1345678, "neckCircumference", 654974],
    ["male", 4082, 7168868, 3491088, "neckCircumference", 1623203],
    ["female", 2208, 3597654, 1369289, "waistCircumference", 1601952],
    ["male", 1774, 3114803, 1392356, "waistCircumference", 1490004],
  ] as const) {
    const fit: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
      AutoMovieHumanParameters.estimateBody(
        { sex, stature: stature / rows },
        { type: "mass", massKg: mass / (10 * rows), ageYears: 30 },
      );
    assert.ok(fit.success);
    assert.ok(nclose(prediction(fit.value, key)!, sum / rows, 1e-10));
  }
  const recent: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody(
      { sex: "female", stature: 1628 },
      { type: "mass", massKg: 68, ageYears: 30 },
    );
  assert.ok(recent.success);
  assert.equal(recent.value.inferred.length, 46);
  assert.equal(recent.value.missing.length, 16);
  assert.equal(prediction(recent.value, "highHipCircumference"), undefined);
  assert.equal(prediction(recent.value, "forearmBreadth"), undefined);
  assert.equal(prediction(recent.value, "acrossBackShoulderWidth"), undefined);
  for (const field of recent.value.inferred) {
    assert.ok(field.rmseMm > 0 && field.p95Mm > 0);
    assert.ok(field.validation > 0 && field.validation <= field.samples);
    assert.equal(recent.value.observed[field.key], undefined);
    assert.ok(field.value > 0);
  }
});

test("mass and BMI give the same prediction and observations retain precedence", (): void => {
  const standard: IAutoMovieHumanBodyAnatomy = {
    sex: "female", stature: 1600, waistCircumference: 720,
  };
  const a: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody(standard, {
      type: "mass", massKg: 64, ageYears: 28,
    });
  const b: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody(standard, {
      type: "bmi", bmi: 25, ageYears: 28,
    });
  assert.ok(a.success && b.success);
  assert.deepEqual(a.value.observed, b.value.observed);
  // 25 kg/m² at 1.6 m is exactly 64 kg. The descriptor choice must
  // preserve the sequence of sites and all held-out evidence.
  assert.equal(a.value.inferred.length, b.value.inferred.length);
  for (let i: number = 0; i < a.value.inferred.length; ++i) {
    const left: AutoMovieHumanParameters.IPrediction = a.value.inferred[i]!;
    const right: AutoMovieHumanParameters.IPrediction = b.value.inferred[i]!;
    assert.equal(left.key, right.key);
    assert.ok(nclose(left.value, right.value, Number.EPSILON * left.value));
    assert.deepEqual({ ...left, value: right.value }, right);
  }
  assert.equal(a.value.observed.waistCircumference, 720);
  standard.stature = 800;
  assert.equal(a.value.observed.stature, 1600);
  assert.equal(a.value.inferred.some((field: AutoMovieHumanParameters.IPrediction): boolean => field.key === "waistCircumference"), false);
  assert.ok(Object.isFrozen(a.value.observed));
  assert.ok(Object.isFrozen(a.value.prior));
  assert.ok(Object.isFrozen(a.value.inferred));
  assert.ok(Object.isFrozen(a.value.missing));
  for (const item of [...a.value.inferred, ...a.value.missing])
    assert.ok(Object.isFrozen(item));
});

test("refuses extrapolation and keeps incompatible inferred tapes absent", (): void => {
  const known: IAutoMovieHumanBodyAnatomy = { stature: 1750, sex: "male" };
  const outside: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody(known, {
      type: "mass", massKg: 140, ageYears: 30,
    });
  const older: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody(known, {
      type: "mass", massKg: 80, ageYears: 49,
    });
  const absent: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody({ stature: 1750 }, {
      type: "mass", massKg: 80, ageYears: 30,
    });
  assert.ok(outside.success && older.success && absent.success);
  assert.equal(outside.value.inferred.length, 0);
  assert.equal(absent.value.inferred.length, 0);
  assert.equal(prediction(older.value, "waistCircumference"), undefined);
  assert.ok(prediction(older.value, "neckCircumference"));
  const conflict: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody(
    { ...known, wristSkinBreadth: 110 },
    { type: "mass", massKg: 80, ageYears: 30 },
  );
  assert.ok(conflict.success);
  assert.equal(prediction(conflict.value, "wristCircumference"), undefined);
  assert.equal(conflict.value.observed.wristSkinBreadth, 110);
  assert.ok(conflict.value.missing.some((field: AutoMovieHumanParameters.IUnresolved): boolean =>
    field.key === "wristCircumference" && field.reason === "conflict",
  ));
  assert.equal(AutoMovieHumanParameters.estimateBody(known, {
    type: "mass", massKg: 0, ageYears: 30,
  }).success, false);
});

test("survey support excludes empty age cells even between represented ages", (): void => {
  const standard: IAutoMovieHumanBodyAnatomy = { stature: 1600, sex: "female" };
  for (const ageYears of [56, 57, 58]) {
    const result: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
      AutoMovieHumanParameters.estimateBody(standard, {
        type: "mass", massKg: 64, ageYears,
      });
    assert.ok(result.success);
    assert.equal(prediction(result.value, "neckCircumference") === undefined, ageYears === 57);
    assert.equal(result.value.missing.some((item: AutoMovieHumanParameters.IUnresolved): boolean =>
      item.key === "neckCircumference" && item.reason === "age",
    ), ageYears === 57);
  }
});

test("reports observations and covariates independently and predicts nothing without covariates", (): void => {
  const result: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody(
    { stature: 0, waistBreadth: 300, waistDepth: 200, waistCircumference: 700 },
    { type: "mass", ageYears: -1, massKg: Infinity },
  );
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map((error: IAutoMovieHumanError): string => error.path), [
    "$.body.anatomy.stature", "$.body.anatomy.waistCircumference", "$.prior.ageYears", "$.prior.massKg",
  ]);
  const { observed, prior, inferred, missing }: AutoMovieHumanParameters.IBodyEstimate = result.value!;
  assert.deepEqual(observed, { stature: 400, waistCircumference: 700, waistBreadth: 300 });
  assert.equal(prior, null);
  assert.deepEqual(inferred, []);
  assert.equal(missing.length, Object.keys(HUMAN_PARAMETER_FIELDS.body.fields.anatomy.fields).length - 3);
  assert.ok(missing.every((item: AutoMovieHumanParameters.IUnresolved): boolean => item.reason === "covariates"));
});

test("an observation that cannot be read is predicted like a missing one", (): void => {
  const prior = { type: "mass", massKg: 68, ageYears: 30 } as const;
  const faulty: ReturnType<typeof AutoMovieHumanParameters.estimateBody> = AutoMovieHumanParameters.estimateBody(
    { sex: "female", stature: 1628, neckCircumference: Number.NaN }, prior,
  );
  const absent: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody({ sex: "female", stature: 1628 }, prior);
  assert.ok(!faulty.success && absent.success);
  assert.deepEqual(faulty.errors.map(({ path }) => path), ["$.body.anatomy.neckCircumference"]);
  assert.deepEqual(faulty.value, absent.value);
});

test("distinguishes unsupported survey groups from missing observations and contradictory arcs", (): void => {
  const standard: IAutoMovieHumanBodyAnatomy = { stature: 1750, sex: "male" };
  for (const [input, ageYears, massKg, key, reason] of [
    [{ stature: 1750 }, 25, 78, "neckCircumference", "covariates"],
    [standard, 17, 180, "neckCircumference", "size"],
    [standard, 49, 78, "waistCircumference", "age"],
    [standard, 52, 78, "waistCircumference", "age"],
    [standard, 17, 78, "highHipCircumference", "unmodelled"],
    [{ ...standard, posteriorCrotchLength: 800 }, 25, 78, "crotchLength", "conflict"],
    [{ ...standard, crotchLength: 300 }, 25, 78, "posteriorCrotchLength", "conflict"],
  ] as const) {
    const result: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
      AutoMovieHumanParameters.estimateBody(input, { type: "mass", ageYears, massKg });
    assert.ok(result.success);
    assert.deepEqual(result.value.missing.find((item: AutoMovieHumanParameters.IUnresolved): boolean => item.key === key), { key, reason });
    assert.equal(prediction(result.value, key), undefined);
  }
  for (const ageYears of [17, 48, 51]) {
    const valid: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
      AutoMovieHumanParameters.estimateBody(standard, { type: "mass", ageYears, massKg: 78 });
    assert.ok(valid.success);
    assert.ok(prediction(valid.value, "waistCircumference"));
  }
});

test("the full admitted affine image lies inside each measurement domain", (): void => {
  // Enclose the disk by independent stature and mass intervals. Add one
  // entire RMS on each standardized coordinate to dominate edge rounding.
  // An affine map reaches its extrema on the corners of this larger box.
  for (const key of Object.keys(HUMAN_SURVEY_MODELS) as (keyof IAutoMovieHumanBodyAnatomy)[]) {
    const model: IHumanSurveyModel = HUMAN_SURVEY_MODELS[key]!;
    const rule: IHumanParameterRule = HUMAN_PARAMETER_FIELDS.body.fields.anatomy.fields[key];
    assert.equal(rule.type, "range");
    for (const sex of ["female", "male"] as const) {
      const group: IHumanSurveySupport = HUMAN_SURVEY_SUPPORT[model.survey][sex];
      assert.ok(group.statureRms > 0 && group.residualRms > 0 && group.radius > 0);
      const height: number = (group.radius + 1) * group.statureRms;
      const mass: number = (group.radius + 1) * group.residualRms + Math.abs(group.slope) * height;
      const [a, b, c]: IHumanSurveyModel[typeof sex] = model[sex];
      const magnitude: number = Math.abs(a) + Math.abs(b) * (group.stature + height)
        + Math.abs(c) * (group.mass + mass);
      // Far more than the four rounded arithmetic operations of a prediction.
      const rounding: number = 64 * Number.EPSILON * magnitude;
      for (const s of [group.stature - height, group.stature + height])
        for (const m of [group.mass - mass, group.mass + mass]) {
          const corner: number = a + b * s + c * m;
          assert.ok(corner > rule.min + rounding && corner < rule.max - rounding, key);
        }
    }
  }
});
