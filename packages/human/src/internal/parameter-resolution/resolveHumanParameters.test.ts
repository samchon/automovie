import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSurveyPrior,
} from "@automovie/interface";
import { test } from "vitest";

import {
  AutoMovieHumanMeasurements,
  AutoMovieHumanParameters,
} from "../../index";
import type { IHumanBodySources } from "../body-anatomy/IHumanBodySources";
import { humanBodyLawPrepareSources } from "../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_MEASURE_TABLE } from "../measure-estimate/HUMAN_MEASURE_TABLE";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { readHumanParameterGroup } from "./readHumanParameterGroup";

test.each([16, 32])("Validate identical parameter groups once and preserve repair finding order for %i inputs", (count): void => {
  let visits = 0;
  const field = { type: "range", min: 0, max: 100, optional: true } as const;
  for (let i = 0; i < count; ++i) {
    const errors: IAutoMovieHumanError[] = [];
    const input = { lower: i, upper: i + 1 };
    const result = readHumanParameterGroup(input, { lower: field, upper: field }, "$", true, errors, (row) => {
      ++visits;
      return Number(row.lower) > Number(row.upper) ? [["upper"]] : [];
    });
    assert.deepEqual(result, input);
    assert.deepEqual(errors, []);
  }
  assert.equal(visits, count);
});

const PRIOR: IAutoMovieHumanSurveyPrior = {
  type: "mass", ageYears: 30, massKg: HUMAN_MEASURE_TABLE.male.mass[0]!,
};

function resolve(input: IAutoMovieHumanParameters): AutoMovieHumanParameters.IResolution {
  const result: ReturnType<typeof AutoMovieHumanParameters.resolve> =
    AutoMovieHumanParameters.resolve(input, PRIOR);
  assert.ok(result.success);
  return result.value;
}

test("compact and full observations reach the public head and limb inputs in millimetres", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.body.anatomy = {
    sex: "male", stature: 1750, cervicaleHeight: 1505, neckCircumference: 391,
    bideltoidBreadth: 479, upperArmLength: 325, forearmLength: 271, calfCircumference: 378,
  };
  input.head.glabellaAboveNasion = 0;
  const compact: ReturnType<typeof AutoMovieHumanMeasurements.convert> =
    AutoMovieHumanMeasurements.convert(input.body.anatomy, PRIOR, input.head);
  assert.ok(compact.success);
  input.body.anatomy.neckBaseCircumference = 435;
  input.extremities = {
    hands: {
      left: { handLength: 171, palmLength: 95, thumbLength: 61, handBreadth: 79 },
      right: { handLength: 183, palmLength: 99, thumbLength: 65, handBreadth: 84 },
    },
    feet: {
      left: { footLength: 233, footBreadth: 90, ankleHeight: 59 },
      right: { footLength: 251, footBreadth: 97, ankleHeight: 68 },
    },
  };
  const full: AutoMovieHumanParameters.IResolution = resolve(input);
  const restored: ReturnType<typeof AutoMovieHumanParameters.replay> =
    AutoMovieHumanParameters.replay(compact.value.author.identity, compact.value.estimate.identity);
  assert.ok(restored.success);
  assert.deepEqual(restored.value.parameters, compact.value.parameters);
  assert.equal(restored.value.author.parameters.body.anatomy.neckBaseCircumference, undefined);
  const mismatch: ReturnType<typeof AutoMovieHumanParameters.replay> =
    AutoMovieHumanParameters.replay(full.author.identity, compact.value.estimate.identity);
  assert.equal(mismatch.success, false);
  assert.equal(mismatch.errors[0]!.path, "$.observed");
  for (const { parameters } of [compact.value, full]) {
    const { head, limbs, measures }: IHumanBodySources.IOriginal =
      humanBodyLawPrepareSources(parameters);
    assert.equal(head.glabellaAboveNasion, 0);
    assert.equal(measures.neckCircumference, 391);
    assert.equal(measures.cervicaleHeight, 1505);
    assert.equal(measures.bideltoidBreadth, 479);
    assert.deepEqual(limbs.arms.upper, { left: 325, right: 325 });
    assert.deepEqual(limbs.arms.lower, { left: 271, right: 271 });
    assert.equal(measures.calfCircumference, 378);
  }
  const { limbs, measures }: IHumanBodySources.IOriginal =
    humanBodyLawPrepareSources(full.parameters);
  assert.equal(measures.neckBaseCircumference, 435);
  assert.equal(limbs.arms.left.palm, 95);
  assert.equal(limbs.arms.right.palm, 99);
  assert.equal(limbs.feet.left.ankle, 59);
  assert.equal(limbs.feet.right.ankle, 68);
});

test("a rejected wrist prediction cannot return through the stature default", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.body.anatomy = { sex: "male", stature: 1750, wristSkinBreadth: 110 };
  const full: AutoMovieHumanParameters.IResolution = resolve(input);
  assert.ok(full.estimate.missing.some((field: AutoMovieHumanParameters.IUnresolved): boolean =>
    field.key === "wristCircumference" && field.reason === "conflict",
  ));
  assert.equal(full.parameters.body.anatomy.wristCircumference, undefined);
  assert.equal(full.measures.wristSkinBreadth, 110);
  // The two arcs between the caliper contacts must each span the full width.
  const tape: number = humanBodyLawPrepareSources(full.parameters).measures.wristCircumference;
  assert.ok(tape > 220, `A ${tape} mm tape cannot wrap a 110 mm wrist.`);
  assert.ok(nclose(full.measures.wristCircumference, tape, 1e-9));
});

test("a measured stylion tape constrains the one omitted caliper only", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.body.anatomy = { wristCircumference: 160, wristDepth: 64, wristBreadth: 70 };
  const full: AutoMovieHumanParameters.IResolution = resolve(input);
  assert.equal(full.measures.wristCircumference, 160);
  assert.equal(full.measures.wristDepth, 64);
  assert.equal(full.measures.wristBreadth, 70);
  // Half the perimeter must span the diagonal. The 48-64-80 triangle
  // gives the largest possible skin breadth, independently of bone breadth.
  assert.ok(full.measures.wristSkinBreadth <= 48);
});

test("full observations outrank inference and remain separate from defaults", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  // The conditional mean at the mean stature and mass is the mean.
  input.body.anatomy = { sex: "male", stature: HUMAN_MEASURE_TABLE.male.stature[0]!, bodyFatPercentage: 17 };
  const first: AutoMovieHumanParameters.IResolution = resolve(input);
  assert.equal(first.measures.bodyFatPercentage, 17);
  assert.equal(first.author.parameters.body.anatomy.neckCircumference, undefined);
  assert.ok(nclose(first.measures.neckCircumference, HUMAN_MEASURE_TABLE.male.neckCircumference[0]!, 1e-9));
  const prediction: AutoMovieHumanParameters.IPrediction | undefined = first.estimate.inferred.find(
    (item: AutoMovieHumanParameters.IPrediction): boolean => item.key === "neckCircumference",
  );
  assert.ok(prediction && prediction.deviationMm > 0);
  input.body.anatomy.neckCircumference = 401;
  const direct: AutoMovieHumanParameters.IResolution = resolve(input);
  assert.equal(direct.measures.neckCircumference, 401);
  assert.equal(direct.estimate.observed.neckCircumference, 401);
  assert.ok(!direct.estimate.inferred.some(
    (item: AutoMovieHumanParameters.IPrediction): boolean => item.key === "neckCircumference",
  ));
  assert.notEqual(first.author.identity, direct.author.identity);
  input.body.anatomy = {};
  const absent: AutoMovieHumanParameters.IResolution = resolve(input);
  assert.equal(absent.estimate.inferred.length, 0);
  assert.equal(absent.parameters.body.anatomy.stature, undefined);
  assert.ok(absent.measures.stature > 0);
});

test("the estimate completes the measures and leaves the posture as stated", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.body.anatomy = { sex: "male", stature: 1750 };
  input.body.posture = { base: "t", elbowFlexion: 20 };
  const full: AutoMovieHumanParameters.IResolution = resolve(input);
  assert.ok(full.estimate.inferred.length > 0);
  assert.deepEqual(full.parameters.body.posture, input.body.posture);
});

test("a record and its survey replay detached from the input", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.extremities = {
    feet: {
      left: { ankleHeight: 65, footLength: 240, footBreadth: 91 },
      right: { ankleHeight: 70, footLength: 250, footBreadth: 94 },
    },
  };
  input.appearance = {
    skin: { oiliness: 0, wrinkles: 0 },
    hair: { style: "short", length: 15, curl: "I", hairline: "round", color: "black" },
    browPair: { left: { color: "black" }, right: { color: "brown" } },
    lashPair: { left: { color: "black", length: 0 }, right: { color: "black", length: 5 } },
    underwear: { bottom: "briefs", top: "none", color: "#AAAAAA" },
  };
  input.pigmentation = { iris: "green", melanin: 0, eumelaninShare: 0, haemoglobin: 0.01 };
  const first: AutoMovieHumanParameters.IResolution = resolve(input);
  const again: AutoMovieHumanParameters.IResolution = resolve(input);
  assert.equal(again.author.identity, first.author.identity);
  assert.equal(again.estimate.identity, first.estimate.identity);
  assert.ok(Object.isFrozen(again.parameters.extremities?.feet?.left));
  assert.notEqual(again.parameters.appearance?.skin, first.parameters.appearance?.skin);
  input.extremities.feet!.left.footLength = 270;
  input.appearance.skin.wrinkles = 1;
  input.pigmentation.melanin = 0.4;
  assert.equal(again.parameters.extremities?.feet?.left.footLength, 240);
  assert.equal(again.parameters.extremities?.feet?.right.footLength, 250);
  assert.equal(again.parameters.appearance?.skin.wrinkles, 0);
  assert.equal(again.parameters.pigmentation?.melanin, 0);
  const author: ReturnType<typeof AutoMovieHumanParameters.restore> =
    AutoMovieHumanParameters.restore(again.author.identity);
  const estimate: ReturnType<typeof AutoMovieHumanParameters.restoreBodyEstimate> =
    AutoMovieHumanParameters.restoreBodyEstimate(again.estimate.identity);
  assert.ok(author.success && estimate.success && estimate.value.prior);
  const replay: ReturnType<typeof AutoMovieHumanParameters.resolve> =
    AutoMovieHumanParameters.resolve(author.value.parameters, estimate.value.prior);
  assert.ok(replay.success);
  assert.equal(replay.value.author.identity, again.author.identity);
  assert.equal(replay.value.estimate.identity, again.estimate.identity);
  const pair: ReturnType<typeof AutoMovieHumanParameters.replay> =
    AutoMovieHumanParameters.replay(again.author.identity, again.estimate.identity);
  assert.ok(pair.success);
  assert.deepEqual(pair.value, first);
  const tampered: string = JSON.stringify({ ...JSON.parse(again.estimate.identity), policy: -1 });
  assert.equal(AutoMovieHumanParameters.replay(again.author.identity, tampered).success, false);
});

test("independent invalid sites are reported together in order and leave a person", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.body.anatomy = { stature: -1, waistBreadth: 300, waistDepth: 200, waistCircumference: 700 };
  input.head.nasalBridgeLength = 29;
  const result: ReturnType<typeof AutoMovieHumanParameters.resolve> =
    AutoMovieHumanParameters.resolve(input, { type: "bmi", bmi: 0, ageYears: 30 });
  assert.equal(result.success, false);
  assert.ok(result.value);
  assert.equal(result.value.estimate.prior, null);
  assert.deepEqual(result.value.estimate.inferred, []);
  // The tape stays with the breadth, which the order names before the depth.
  assert.deepEqual(result.value.author.parameters.body.anatomy, { waistCircumference: 700, waistBreadth: 300 });
  assert.deepEqual(result.errors.map((error: IAutoMovieHumanError): string => error.path), [
    "$.body.anatomy.stature", "$.body.anatomy.waistCircumference", "$.prior.bmi",
    "$.head.nasalBridgeLength",
  ]);
});


test("choosing defaults and admitting a person read each author observation once", (): void => {
  for (const count of [1, 2]) {
    const reads: number[] = [0, 0, 0];
    for (let i: number = 0; i < count; ++i) {
      const input = createHumanParameterExample();
      const body = input.body;
      const anatomy = body.anatomy;
      Object.defineProperty(input, "body", { get() { ++reads[0]!; return body; } });
      Object.defineProperty(body, "anatomy", { get() { ++reads[1]!; return anatomy; } });
      Object.defineProperty(anatomy, "sex", { get() { ++reads[2]!; return "male"; } });
      const value = resolve(input);
      assert.equal(value.author.parameters.body.anatomy.sex, "male");
    }
    assert.deepEqual(reads, [count, count, count]);
  }
});

test("resolution and replay keep independent age, stature and shoulder warnings with their sources", (): void => {
  const prior = { ...PRIOR, ageYears: 0 };
  const input = createHumanParameterExample();
  input.body.anatomy = {
    sex: "female", stature: 2200, cervicaleHeight: 1500, acromialHeight: 1350,
    acrossBackShoulderWidth: 250, waistBreadth: 0,
  };
  const failed = AutoMovieHumanParameters.resolve(input, prior);
  assert.ok(!failed.success && failed.value);
  assert.deepEqual(failed.errors.map(({ path }) => path), ["$.body.anatomy.waistBreadth"]);
  delete input.body.anatomy.waistBreadth;
  const resolved = AutoMovieHumanParameters.resolve(input, prior);
  assert.ok(resolved.success);
  assert.deepEqual(failed.value, resolved.value);
  assert.deepEqual(failed.warnings, resolved.warnings);
  const { author, estimate } = resolved.value;
  const saved = AutoMovieHumanParameters.restoreBodyEstimate(estimate.identity);
  assert.ok(saved.success);
  const replay = AutoMovieHumanParameters.replay(author.identity, estimate.identity);
  assert.ok(replay.success);
  assert.deepEqual(replay.value, resolved.value);
  assert.deepEqual(replay.warnings, saved.warnings);
  assert.deepEqual(replay.warnings?.map(({ path }) => path),
    resolved.warnings?.map(({ path }) => path.replace("$.body.anatomy", "$.observed")));
  const paths = replay.warnings!.map(({ path }) => path);
  assert.ok(paths.includes("$.observed.stature"));
  assert.deepEqual(paths.slice(-2), ["$.prior.ageYears", "$.observed.acrossBackShoulderWidth"]);
});
