import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import type { IAutoMovieHumanBodyAnatomy, IAutoMovieHumanError } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_MEASURE_TABLE } from "../measure-estimate/HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "../measure-estimate/HumanMeasureName";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import type { IHumanParameterRule } from "./IHumanParameterRule";
import { humanParameterDomain } from "./humanParameterDomain";

/** Read a predicted site without erasing the distinction from observations. */
function prediction(
  estimate: AutoMovieHumanParameters.IBodyEstimate,
  key: AutoMovieHumanParameters.IPrediction["key"],
): number | undefined {
  return estimate.inferred.find((item: AutoMovieHumanParameters.IPrediction): boolean => item.key === key)?.value;
}

test("a person of the mean stature and mass has the mean of every measure", (): void => {
  for (const sex of ["female", "male"] as const) {
    const fit: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
      AutoMovieHumanParameters.estimateBody(
        { sex, stature: HUMAN_MEASURE_TABLE[sex].stature[0]! },
        { type: "mass", massKg: HUMAN_MEASURE_TABLE[sex].mass[0]!, ageYears: 30 },
      );
    assert.ok(fit.success);
    for (const { key, value, deviationMm } of fit.value.inferred) {
      assert.ok(nclose(value, HUMAN_MEASURE_TABLE[sex][key as HumanMeasureName][0]!, 1e-9), key);
      assert.ok(deviationMm > 0);
      assert.equal(fit.value.observed[key], undefined);
    }
    // No observation of these sites follows from a survey mean.
    for (const key of [
      "craniovertebralAngle", "highHipCircumference", "forearmBreadth", "acrossBackShoulderWidth",
      "rectusAbdominisThickness", "abdominalSubcutaneousFatThickness",
      "breastBaseWidth", "breastFoldHeight", "breastProjection", "breastUpperFullness", "breastSag",
      "trapeziusSlope", "deltoidHeight", "glutealFoldLength",
    ] as const) {
      assert.equal(prediction(fit.value, key), undefined);
      assert.deepEqual(fit.value.missing.find((item): boolean => item.key === key), { key, reason: "unmodelled" });
    }
  }
  // Sum of the integer column of 2,208 women, ANSUR 1988. The table keeps a tenth of a millimetre.
  assert.ok(nclose(HUMAN_MEASURE_TABLE.female.waistCircumference[0]!, 1601952 / 2208, 0.05));
});

test("every known measure moves the others with it", (): void => {
  const prior = { type: "mass", massKg: 62, ageYears: 30 } as const;
  const [narrow, wide]: AutoMovieHumanParameters.IBodyEstimate[] = [900, 1040].map((hipCircumference) => {
    const fit: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
      AutoMovieHumanParameters.estimateBody({ sex: "female", stature: 1630, hipCircumference }, prior);
    assert.ok(fit.success);
    return fit.value;
  });
  for (const key of ["thighCircumference", "hipBreadth", "buttockDepth"] as const)
    assert.ok(prediction(wide!, key)! > prediction(narrow!, key)!, key);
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

test("names what lies outside of the surveyed adults and estimates it all the same", (): void => {
  const known: IAutoMovieHumanBodyAnatomy = { stature: 1750, sex: "male" };
  for (const [input, ageYears, massKg, paths] of [
    [known, 30, 140, []],
    [known, 70, 80, ["$.prior.ageYears"]],
    [known, 9, 80, ["$.prior.ageYears"]],
    [{ ...known, waistCircumference: 1300 }, 30, 140, ["$.body.anatomy.waistCircumference"]],
  ] as const) {
    const result: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
      AutoMovieHumanParameters.estimateBody(input, { type: "mass", massKg, ageYears });
    assert.ok(result.success);
    assert.deepEqual((result.warnings ?? []).map(({ path }) => path), paths);
    assert.ok(prediction(result.value, "neckCircumference")! > 0);
  }
  const absent: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody({ stature: 1750 }, { type: "mass", massKg: 80, ageYears: 30 });
  assert.ok(absent.success);
  assert.equal(absent.value.inferred.length, 0);
  assert.equal(AutoMovieHumanParameters.estimateBody(known, {
    type: "mass", massKg: 0, ageYears: 30,
  }).success, false);
});

test("reports observations and covariates independently and predicts nothing without covariates", (): void => {
  const result: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody(
    { stature: 0, waistBreadth: 300, waistDepth: 200, waistCircumference: 700 },
    { type: "mass", ageYears: -1, massKg: -5 },
  );
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map((error: IAutoMovieHumanError): string => error.path), [
    "$.body.anatomy.stature", "$.body.anatomy.waistCircumference", "$.prior.ageYears", "$.prior.massKg",
  ]);
  const { observed, prior, inferred, missing }: AutoMovieHumanParameters.IBodyEstimate = result.value!;
  assert.deepEqual(observed, { waistCircumference: 700, waistBreadth: 300 });
  assert.equal(prior, null);
  assert.deepEqual(inferred, []);
  assert.equal(missing.length, Object.keys(HUMAN_PARAMETER_FIELDS.body.fields.anatomy.fields).length - 2);
  assert.ok(missing.every((item: AutoMovieHumanParameters.IUnresolved): boolean => item.reason === "covariates"));
});

test("an observation that cannot be read is predicted like a missing one", (): void => {
  const prior = { type: "mass", massKg: 68, ageYears: 30 } as const;
  const faulty: ReturnType<typeof AutoMovieHumanParameters.estimateBody> = AutoMovieHumanParameters.estimateBody(
    { sex: "female", stature: 1628, neckCircumference: -1 }, prior,
  );
  const absent: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody({ sex: "female", stature: 1628 }, prior);
  assert.ok(!faulty.success && absent.success);
  assert.deepEqual(faulty.errors.map(({ path }) => path), ["$.body.anatomy.neckCircumference"]);
  assert.deepEqual(faulty.value, absent.value);
});

test("distinguishes a measure without a survey from missing observations and contradictory tapes", (): void => {
  const standard: IAutoMovieHumanBodyAnatomy = { stature: 1750, sex: "male" };
  for (const [input, ageYears, massKg, key, reason] of [
    [{ stature: 1750 }, 25, 78, "neckCircumference", "covariates"],
    [standard, 17, 78, "highHipCircumference", "unmodelled"],
    [{ ...standard, wristSkinBreadth: 110 }, 30, 80, "wristCircumference", "conflict"],
    [{ ...standard, posteriorCrotchLength: 800 }, 25, 78, "crotchLength", "conflict"],
    [{ ...standard, crotchLength: 150 }, 25, 78, "posteriorCrotchLength", "conflict"],
  ] as const) {
    const result: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
      AutoMovieHumanParameters.estimateBody(input, { type: "mass", ageYears, massKg });
    assert.ok(result.success);
    assert.deepEqual(result.value.missing.find((item: AutoMovieHumanParameters.IUnresolved): boolean => item.key === key), { key, reason });
    assert.equal(prediction(result.value, key), undefined);
  }
});

test("names the unit in which an unusual measure would be usual", (): void => {
  for (const [stature, unit] of [[1.7, "metres"], [170, "centimetres"], [66, "inches"], [2720, null]] as const) {
    const result: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
      AutoMovieHumanParameters.estimateBody({ sex: "female", stature }, { type: "mass", massKg: 60, ageYears: 30 });
    assert.ok(result.success);
    const reason: string = result.warnings!.find(({ path }): boolean => path === "$.body.anatomy.stature")!.reason;
    assert.equal(reason.includes("It would be usual in"), unit !== null);
    if (unit !== null) assert.ok(reason.includes(`in ${unit}:`), reason);
  }
});

test("three deviations around every mean lie inside the domain of the measure", (): void => {
  for (const sex of ["female", "male"] as const)
    for (const [key, [mean, spread]] of Object.entries(HUMAN_MEASURE_TABLE[sex])) {
      const rule: IHumanParameterRule | undefined =
        HUMAN_PARAMETER_FIELDS.body.fields.anatomy.fields[key as keyof IAutoMovieHumanBodyAnatomy];
      if (rule === undefined) continue;
      assert.ok(rule.type === "range" || rule.type === "measure");
      const { admits }: ReturnType<typeof humanParameterDomain> = humanParameterDomain(rule);
      assert.ok(admits(mean! - 3 * spread!) && admits(mean! + 3 * spread!), key);
    }
});

test("propagates a warning finding when acrossBackShoulderWidth cannot be met", (): void => {
  const anatomy: IAutoMovieHumanBodyAnatomy = {
    sex: "female",
    cervicaleHeight: 1500,
    acromialHeight: 1350,
    acrossBackShoulderWidth: 250,
  };
  const prior = { type: "mass", massKg: 62, ageYears: 30 } as const;
  const est = AutoMovieHumanParameters.estimateBody(anatomy, prior);
  assert.ok(est.success);
  assert.ok(
    (est.warnings ?? []).some((w: IAutoMovieHumanError): boolean =>
      w.path === "$.body.anatomy.acrossBackShoulderWidth" && w.reason.includes("250.0")),
    JSON.stringify(est.warnings),
  );
  const biacromial: number | undefined = prediction(est.value, "biacromialBreadth");
  assert.ok(biacromial !== undefined && biacromial > 250);

  const resolved = AutoMovieHumanParameters.resolve(
    { body: { anatomy }, head: HUMAN_TEST_PEOPLE.averageWoman.params.head },
    prior,
  );
  assert.ok(resolved.success);
  assert.ok(
    (resolved.warnings ?? []).some((w: IAutoMovieHumanError): boolean =>
      w.path === "$.body.anatomy.acrossBackShoulderWidth" && w.reason.includes("250.0")),
    JSON.stringify(resolved.warnings),
  );
});

test("omits non-positive linear extrapolations as conflicts instead of emitting negative predictions", (): void => {
  // The calf follows the lines of growth, 0.247 of the stature less 70 mm, and those end above the floor down to a stature of 283.
  const fit = AutoMovieHumanParameters.estimateBody(
    { sex: "male", stature: 150 },
    { type: "mass", massKg: 78, ageYears: 30 },
  );
  assert.ok(fit.success);
  assert.ok(fit.value.inferred.every((item): boolean => 0 < item.value && item.value < Infinity));
  assert.deepEqual(
    fit.value.missing.find((item): boolean => item.key === "calfHeight"),
    { key: "calfHeight", reason: "conflict" },
  );
});


test("hip calipers and the tape meet at buttock height, independently of the thighs", (): void => {
  const prior = { type: "mass", ageYears: 30, massKg: 68 } as const;
  for (const axis of ["hipBreadth", "buttockDepth"] as const) {
    const result = AutoMovieHumanParameters.estimateBody({ [axis]: 330, hipCircumference: 660 }, prior);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path, expected }) => [path, expected]), [
      ["$.body.anatomy.hipCircumference", "a girth above 660 mm"],
    ]);
    assert.deepEqual(result.value.observed, { hipCircumference: 660 });
  }
  const valid = AutoMovieHumanParameters.estimateBody({
    hipBreadth: 250, buttockDepth: 250, hipCircumference: 250 * Math.PI,
    thighCircumference: 330 * Math.PI,
  }, prior);
  assert.ok(valid.success);
  assert.equal(valid.value.observed.hipBreadth, 250);
  assert.equal(valid.value.observed.thighCircumference, 330 * Math.PI);
  for (const hipCircumference of [699, 1001]) {
    const failed = AutoMovieHumanParameters.estimateBody({ hipBreadth: 300, buttockDepth: 200, hipCircumference }, prior);
    assert.ok(!failed.success);
    assert.deepEqual(failed.errors.map(({ path }) => path), ["$.body.anatomy.hipCircumference"]);
  }
});

test("a repeated height relation is named once and independent errors keep their order", (): void => {
  const prior = { type: "mass", massKg: 68, ageYears: 0 } as const;
  const estimate = AutoMovieHumanParameters.estimateBody({
    stature: 1700, waistHeight: 1701, buttockHeight: 1702, inseam: 1703,
  }, prior);
  assert.ok(!estimate.success);
  assert.deepEqual(estimate.errors.map(({ path }) => path), [
    "$.body.anatomy.waistHeight", "$.body.anatomy.buttockHeight", "$.body.anatomy.inseam",
  ]);
  assert.deepEqual(estimate.warnings?.map(({ path }) => path), ["$.prior.ageYears"]);
});
