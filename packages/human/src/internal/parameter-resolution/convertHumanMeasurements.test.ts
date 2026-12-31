import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";

import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanError,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanSurveyPrior,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanMeasurements } from "../../generation/anatomy/AutoMovieHumanMeasurements";
import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import type { IAutoMovieHumanMeasurements } from "../../typings/IAutoMovieHumanMeasurements";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { HUMAN_AVERAGE_PARAMETERS } from "./HUMAN_AVERAGE_PARAMETERS";

const PRIOR: IAutoMovieHumanSurveyPrior = { type: "mass", massKg: 78, ageYears: 30 };

/** A male record whose chest girth lies inside its breadth-depth box. */
function createMeasurements(): IAutoMovieHumanMeasurements {
  return {
    sex: "male",
    stature: 1756,
    chestCircumference: 990,
    chestBreadth: 320,
    chestDepth: 240,
    waistCircumference: 840,
    hipCircumference: 980,
    thighCircumference: 600,
    upperArmLength: 335,
    biacromialBreadth: 397,
    bideltoidBreadth: 490,
  };
}

function convert(
  measurements: IAutoMovieHumanMeasurements,
  head: IAutoMovieHumanHeadIdentity = createHumanParameterExample().head,
  prior: IAutoMovieHumanSurveyPrior = PRIOR,
): AutoMovieHumanMeasurements.IConversion {
  const result: ReturnType<typeof AutoMovieHumanMeasurements.convert> =
    AutoMovieHumanMeasurements.convert(measurements, prior, head);
  assert.ok(result.success);
  return result.value;
}

function paths(
  measurements: IAutoMovieHumanMeasurements,
  prior: IAutoMovieHumanSurveyPrior,
  head: IAutoMovieHumanHeadIdentity,
): string[] {
  const result: ReturnType<typeof AutoMovieHumanMeasurements.convert> =
    AutoMovieHumanMeasurements.convert(measurements, prior, head);
  assert.equal(result.success, false);
  assert.ok(result.value);
  return result.errors.map((error: IAutoMovieHumanError): string => error.path);
}

test("an omitted measurement stays out of the observations and takes an estimate or default", (): void => {
  const value: AutoMovieHumanMeasurements.IConversion = convert(
    { sex: "female", stature: 1628 },
    createHumanParameterExample().head,
    { type: "mass", massKg: 68, ageYears: 30 },
  );
  assert.deepEqual(value.estimate.observed, { sex: "female", stature: 1628 });
  assert.notEqual(value.estimate.inferred.length, 0);
  const anatomy: IAutoMovieHumanBodyAnatomy = value.parameters.body.anatomy;
  for (const item of value.estimate.inferred) {
    assert.equal(anatomy[item.key], item.value);
    assert.equal(value.measures[item.key], item.value);
  }
  for (const item of value.estimate.missing) assert.equal(anatomy[item.key], undefined);
  // ISO 8559-1 5.3.12 top hip girth: no survey took it, so nobody has it who does not state it.
  const missing: AutoMovieHumanParameters.IUnresolved | undefined = value.estimate.missing.find(
    (item: AutoMovieHumanParameters.IUnresolved): boolean => item.key === "highHipCircumference",
  );
  assert.equal(missing?.reason, "unmodelled");
  assert.equal(value.measures.highHipCircumference, undefined);

  // Without a sex no population is chosen for the estimate. With the mean
  // woman's head, the resolver takes the mean woman of ANSUR 1988, 1629.4 mm tall.
  const empty: AutoMovieHumanMeasurements.IConversion = convert({}, HUMAN_AVERAGE_PARAMETERS.female.head);
  assert.deepEqual(empty.parameters.body.anatomy, {});
  assert.equal(empty.estimate.inferred.length, 0);
  assert.equal(empty.measures.sex, "female");
  assert.equal(empty.measures.stature, 1629.4);
});

test("reads a measure of the body beside the compact ones", (): void => {
  const anatomy: IAutoMovieHumanBodyAnatomy = { sex: "male", stature: 1756, highHipCircumference: 1100 };
  const value: AutoMovieHumanMeasurements.IConversion = convert(anatomy);
  assert.deepEqual(value.estimate.observed, anatomy);
  assert.equal(value.measures.highHipCircumference, 1100);
});

test("abdominal layers remain independent observations through conversion at the same waist", (): void => {
  const base = createMeasurements();
  const original = convert(base);
  for (const key of ["rectusAbdominisThickness", "abdominalSubcutaneousFatThickness"] as const) {
    assert.equal(original.measures[key], undefined);
    const thickness = key === "rectusAbdominisThickness" ? 12 : 23;
    const changed = convert({ ...base, [key]: thickness });
    assert.deepEqual(changed.estimate.observed, { ...original.estimate.observed, [key]: thickness });
    assert.deepEqual(changed.estimate.inferred, original.estimate.inferred);
    assert.deepEqual(changed.measures, { ...original.measures, [key]: thickness });
    assert.equal(changed.parameters.body.anatomy[key], thickness);
    for (const invalid of [0, -1])
      assert.deepEqual(paths({ ...base, [key]: invalid }, PRIOR, createHumanParameterExample().head),
        [`$.body.anatomy.${key}`]);
  }
});

test("direct profile observations cross admission without entering the population estimate", () => {
  const base = createMeasurements();
  const ordinary = convert(base);
  const profile = {
    breastBaseWidth: 120, breastFoldHeight: 1150, breastProjection: 36,
    breastUpperFullness: 0, breastSag: 0, trapeziusSlope: 0, deltoidHeight: 74, glutealFoldLength: 105,
  };
  const stated = convert({ ...base, ...profile });
  assert.deepEqual(stated.estimate.inferred, ordinary.estimate.inferred);
  assert.deepEqual(stated.estimate.observed, { ...ordinary.estimate.observed, ...profile });
  assert.deepEqual(stated.measures, { ...ordinary.measures, ...profile });
  for (const [key, invalid] of [["breastUpperFullness", 101], ["breastSag", -1], ["trapeziusSlope", 91]] as const)
    assert.deepEqual(paths({ ...base, [key]: invalid }, PRIOR, createHumanParameterExample().head),
      [`$.body.anatomy.${key}`]);
});

test("keeps every measure a front and side photo can set", (): void => {
  // Male ANSUR means (IAutoMovieHumanBodyAnatomy) where published; calf height
  // and midpatella height lie between the ankle and the knee.
  const photo: Record<AutoMovieRecoveryHumanPhotoField, number> = {
    stature: 1756,
    cervicaleHeight: 1517,
    sideNeckPointHeight: 1509,
    suprasternaleHeight: 1438,
    acromialHeight: 1441,
    axillaHeight: 1329,
    waistHeight: 1127,
    glutealFurrowHeight: 814,
    midpatellaHeight: 488,
    calfHeight: 360,
    inseam: 770,
    bideltoidBreadth: 492,
    chestBreadth: 321,
    waistBreadth: 302,
    hipBreadth: 342,
    chestDepth: 243,
    waistDepth: 220,
    buttockDepth: 249,
  };
  const measurements: IAutoMovieHumanMeasurements = { sex: "male" };
  // Each write also proves at compile time that the field is a measurement.
  for (const key of Object.keys(photo) as AutoMovieRecoveryHumanPhotoField[]) measurements[key] = photo[key];
  const value: AutoMovieHumanMeasurements.IConversion = convert(measurements);
  for (const key of Object.keys(photo) as AutoMovieRecoveryHumanPhotoField[]) {
    assert.equal(value.estimate.observed[key], photo[key]);
    assert.equal(value.measures[key], photo[key]);
  }
});

test("measurements keep their values and the natural waist tape encloses its calipers", (): void => {
  const measurements: IAutoMovieHumanMeasurements = createMeasurements();
  const value: AutoMovieHumanMeasurements.IConversion = convert(measurements);
  assert.deepEqual(value.estimate.observed, measurements);
  for (const [key, supplied] of Object.entries(measurements))
    assert.equal(value.measures[key as keyof IAutoMovieHumanMeasurements], supplied);
  for (const item of value.estimate.inferred)
    assert.equal(Object.hasOwn(measurements, item.key), false);
  // A convex section of breadth W and depth D has a perimeter between the
  // rhombus on those diagonals, 2 sqrt(W^2 + D^2), and the box, 2 (W + D).
  // Both natural waist calipers share the tape's plane.
  const m: IAutoMovieHumanBodyMeasures = value.measures;
  assert.ok(m.waistCircumference >= 2 * AutoMovieGeometryMath.hypot(m.waistBreadth, m.waistDepth) - 1e-9);
  assert.ok(m.waistCircumference <= 2 * (m.waistBreadth + m.waistDepth) + 1e-9);
});

test("editing one measurement keeps the others and moves the estimates that go with it", (): void => {
  const before: AutoMovieHumanMeasurements.IConversion = convert(createMeasurements());
  assert.notEqual(before.estimate.inferred.length, 0);
  function estimate(value: AutoMovieHumanMeasurements.IConversion, key: keyof IAutoMovieHumanBodyAnatomy): number {
    return value.estimate.inferred.find((item): boolean => item.key === key)!.value;
  }
  for (const [key, edited, beside] of [
    ["thighCircumference", 640, "lowerThighCircumference"],
    ["hipCircumference", 1030, "hipBreadth"],
  ] as const) {
    const measurements: IAutoMovieHumanMeasurements = createMeasurements();
    measurements[key] = edited;
    const after: AutoMovieHumanMeasurements.IConversion = convert(measurements);
    assert.equal(after.measures[key], edited);
    for (const [other, supplied] of Object.entries(measurements))
      assert.equal(after.measures[other as keyof IAutoMovieHumanMeasurements], supplied);
    assert.ok(estimate(after, beside) > estimate(before, beside));
  }
});

test("keeps the baseline head as a detached copy", (): void => {
  const head: IAutoMovieHumanHeadIdentity = createHumanParameterExample().head;
  const value: AutoMovieHumanMeasurements.IConversion = convert(createMeasurements(), head);
  assert.deepEqual(value.parameters.head, createHumanParameterExample().head);
  assert.notEqual(value.parameters.head, head);
  assert.ok(Object.isFrozen(value.parameters.head));
  assert.ok(Object.isFrozen(value.parameters.body.anatomy));
  assert.deepEqual(head, createHumanParameterExample().head);
});

test("takes every size of a person and reports only what can be no size", (): void => {
  const head: IAutoMovieHumanHeadIdentity = createHumanParameterExample().head;
  // A premature baby and the tallest man on record.
  for (const stature of [350, 2720])
    assert.equal(convert({ sex: "male", stature }).measures.stature, stature);
  assert.deepEqual(paths({ stature: 0 }, PRIOR, head), ["$.body.anatomy.stature"]);
  assert.deepEqual(paths({ chestDepth: -30 }, PRIOR, head), ["$.body.anatomy.chestDepth"]);
});

test("reports contradictory measurements at one level", (): void => {
  const head: IAutoMovieHumanHeadIdentity = createHumanParameterExample().head;
  // A 700 mm girth is below the 721 mm rhombus perimeter of 300 by 200 mm.
  assert.deepEqual(
    paths({ waistBreadth: 300, waistDepth: 200, waistCircumference: 700 }, PRIOR, head),
    ["$.body.anatomy.waistCircumference"],
  );
  assert.equal(
    convert({ waistBreadth: 300, waistDepth: 200, waistCircumference: 800 }).measures.waistCircumference,
    800,
  );
});

test("reports body, covariate and head findings together in order", (): void => {
  const head: IAutoMovieHumanHeadIdentity = createHumanParameterExample().head;
  head.face.intercanthalWidth = 0;
  assert.deepEqual(paths({ stature: 0 }, { type: "mass", massKg: 70, ageYears: -1 }, head), [
    "$.body.anatomy.stature",
    "$.prior.ageYears",
    "$.head.face.intercanthalWidth",
  ]);
  assert.deepEqual(paths({ stature: 1700 }, PRIOR, head), ["$.head.face.intercanthalWidth"]);
});
