import assert from "node:assert/strict";

import type { IAutoMovieHumanError, IAutoMovieHumanSurveyPrior } from "@automovie/interface";
import { test } from "vitest";

import { humanAnthropometry } from "./humanAnthropometry";
import { humanSkinMeasurements } from "./humanSkinMeasurements";

const prior: IAutoMovieHumanSurveyPrior = { type: "mass", ageYears: 30, massKg: 80 };

test("observations win and absent fields stay missing without a prior", (): void => {
  const result: ReturnType<typeof humanAnthropometry> = humanAnthropometry({
    chestCircumference: 1000,
    kyphoticAngle: 30,
  });
  assert.ok(result.success);
  assert.deepEqual(result.value.chestCircumference, { type: "observed", value: 1000 });
  assert.deepEqual(result.value.kyphoticAngle, { type: "observed", value: 30 });
  assert.equal(result.value.stature.type, "missing");
  assert.equal(result.value.sex.type, "missing");
  assert.deepEqual(humanSkinMeasurements(result.value), { chestCircumference: 1000, kyphoticAngle: 30 });
});

test("survey predictions retain their source and obey population limits", (): void => {
  const result: ReturnType<typeof humanAnthropometry> = humanAnthropometry(
    { sex: "male", stature: 1750, wristCircumference: 171 },
    prior,
  );
  assert.ok(result.success);
  assert.deepEqual(result.value.wristCircumference, { type: "observed", value: 171 });
  assert.equal(result.value.chestCircumference.type, "estimated");
  assert.equal(result.value.chestCircumference.source, "ANSUR 1988, joint distribution of the measures");
  const measures: ReturnType<typeof humanSkinMeasurements> = humanSkinMeasurements(result.value);
  assert.equal(measures.chestCircumference, result.value.chestCircumference.value);
  assert.equal(measures.wristCircumference, 171);
  assert.equal(measures.sex, "male");
  const outside: ReturnType<typeof humanAnthropometry> = humanAnthropometry(
    { sex: "male", stature: 1750 },
    { ...prior, ageYears: 2 },
  );
  assert.ok(outside.success);
  assert.equal(outside.value.chestCircumference.type, "estimated");
  assert.ok(outside.warnings?.some((warning: IAutoMovieHumanError): boolean => warning.path === "$.prior.ageYears"));
});

test("a tape that cannot enclose its calipers is reported at the nearest length that can", (): void => {
  // A 300 by 225 mm box admits tapes from 750 to 1050 mm, and both calipers lie
  // within normal adult male variation so only the tape itself is reported.
  for (const survey of [undefined, prior]) {
    const result: ReturnType<typeof humanAnthropometry> = humanAnthropometry(
      { sex: "male", stature: 1750, waistCircumference: 700, waistBreadth: 300, waistDepth: 225 }, survey,
    );
    assert.ok(result.success);
    assert.ok(result.value.waistCircumference.type === "observed");
    assert.ok(Math.abs(result.value.waistCircumference.value - 750) < 0.01);
    assert.deepEqual(result.value.waistDepth, { type: "observed", value: 225 });
    assert.deepEqual(result.warnings?.map(({ path, severity, value }) => [path, severity, value]),
      [["$.body.anatomy.waistCircumference", "warning", 700]]);
  }
});

test("invalid observations and an invalid prior are warnings beside missing sites", (): void => {
  const result: ReturnType<typeof humanAnthropometry> = humanAnthropometry(
    { stature: -1750 },
    { type: "mass", ageYears: 30, massKg: -1 },
  );
  assert.ok(result.success);
  assert.deepEqual(result.warnings?.map((error: IAutoMovieHumanError): string[] => [error.path, error.severity]), [
    ["$.body.anatomy.stature", "warning"], ["$.prior.massKg", "warning"],
  ]);
  assert.deepEqual(result.value.stature, { type: "missing", reason: "covariates" });
});


test("an unread caliper and a prior outside the survey both reach the report", (): void => {
  const result = humanAnthropometry(
    { sex: "male", stature: 1750, waistDepth: 0 },
    { ...prior, ageYears: 0 },
  );
  assert.ok(result.success);
  assert.deepEqual(result.warnings?.map(({ path }) => path), ["$.body.anatomy.waistDepth", "$.prior.ageYears"]);
  assert.ok(result.warnings?.every(({ severity }) => severity === "warning"));
  assert.deepEqual(result.value.stature, { type: "observed", value: 1750 });
  assert.equal(result.value.waistDepth.type, "estimated");
});
