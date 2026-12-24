import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import type {
  IAutoMovieHumanBodySources,
  IAutoMovieHumanError,
  IAutoMovieHumanSurveyPrior,
} from "@automovie/interface";
import { test } from "vitest";

import {
  AutoMovieHumanMeasurements,
  AutoMovieHumanParameters,
  type IAutoMovieHumanParametersSchema,
} from "../../index";
import { humanBodyLawPrepareSources } from "../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_MEASURE_TABLE } from "../measure-estimate/HUMAN_MEASURE_TABLE";
import { HUMAN_RIG_CONTROLS_ANGLES } from "../kinematics/rig-controls/HUMAN_RIG_CONTROLS_ANGLES";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";

const PRIOR: IAutoMovieHumanSurveyPrior = {
  type: "mass", ageYears: 30, massKg: HUMAN_MEASURE_TABLE.male.mass[0]!,
};

function resolve(input: IAutoMovieHumanParametersSchema): AutoMovieHumanParameters.IResolution {
  const result: ReturnType<typeof AutoMovieHumanParameters.resolve> =
    AutoMovieHumanParameters.resolve(input, PRIOR);
  assert.ok(result.success);
  return result.value;
}

test("compact and full observations reach the public head and limb inputs in millimetres", (): void => {
  const input: IAutoMovieHumanParametersSchema = createHumanParameterExample();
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
    const { head, limbs, measures }: IAutoMovieHumanBodySources.IOriginal =
      humanBodyLawPrepareSources(parameters);
    assert.equal(head.glabellaAboveNasion, 0);
    assert.equal(measures.neckCircumference, 391);
    assert.equal(measures.cervicaleHeight, 1505);
    assert.equal(limbs.arms.bideltoid, 479);
    assert.equal(limbs.arms.upper, 325);
    assert.equal(limbs.arms.lower, 271);
    assert.equal(limbs.legs.calf, 378);
  }
  const { limbs, measures }: IAutoMovieHumanBodySources.IOriginal =
    humanBodyLawPrepareSources(full.parameters);
  assert.equal(measures.neckBaseCircumference, 435);
  assert.equal(limbs.arms.left.palm, 95);
  assert.equal(limbs.arms.right.palm, 99);
  assert.equal(limbs.feet.left.ankle, 59);
  assert.equal(limbs.feet.right.ankle, 68);
});

test("a rejected wrist prediction cannot return through the stature default", (): void => {
  const input: IAutoMovieHumanParametersSchema = createHumanParameterExample();
  input.body.anatomy = { sex: "male", stature: 1750, wristSkinBreadth: 110 };
  const full: AutoMovieHumanParameters.IResolution = resolve(input);
  assert.ok(full.estimate.missing.some((field: AutoMovieHumanParameters.IUnresolved): boolean =>
    field.key === "wristCircumference" && field.reason === "conflict",
  ));
  assert.equal(full.parameters.body.anatomy.wristCircumference, undefined);
  assert.equal(full.measures.wristSkinBreadth, 110);
  // The two arcs between the caliper contacts must each span the full width.
  const tape: number = humanBodyLawPrepareSources(full.parameters).limbs.arms.wrist;
  assert.ok(tape > 220, `A ${tape} mm tape cannot wrap a 110 mm wrist.`);
  assert.ok(nclose(full.measures.wristCircumference, tape, 1e-9));
});

test("a measured stylion tape constrains the one omitted caliper only", (): void => {
  const input: IAutoMovieHumanParametersSchema = createHumanParameterExample();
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
  const input: IAutoMovieHumanParametersSchema = createHumanParameterExample();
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

test("a neutral record and survey replay independently of bilateral pose", (): void => {
  const input: IAutoMovieHumanParametersSchema = createHumanParameterExample();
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
  const neutral: AutoMovieHumanParameters.IResolution = resolve(input);
  assert.equal(neutral.pose, undefined);
  input.pose = {
    head: { jaw: { opening: 54 }, tongue: { curl: -1, press: 0 } },
    legs: { left: { knee: { flexion: 30 } }, right: { knee: { flexion: -0 } } },
  };
  const posed: AutoMovieHumanParameters.IResolution = resolve(input);
  assert.equal(posed.author.identity, neutral.author.identity);
  assert.equal(posed.estimate.identity, neutral.estimate.identity);
  assert.equal(posed.pose?.head?.jaw?.opening, 54);
  assert.equal(posed.pose?.head?.tongue?.curl, -1);
  assert.equal(posed.pose?.legs?.left.knee?.flexion, 30);
  assert.equal(posed.pose?.legs?.right.knee?.flexion, 0);
  assert.ok(Object.isFrozen(posed.pose?.legs?.left.knee));
  assert.ok(Object.isFrozen(posed.parameters.extremities?.feet?.left));
  assert.notEqual(posed.parameters.appearance?.skin, neutral.parameters.appearance?.skin);
  input.extremities.feet!.left.footLength = 270;
  input.appearance.skin.wrinkles = 1;
  input.pigmentation.melanin = 0.4;
  assert.equal(posed.parameters.extremities?.feet?.left.footLength, 240);
  assert.equal(posed.parameters.extremities?.feet?.right.footLength, 250);
  assert.equal(posed.parameters.appearance?.skin.wrinkles, 0);
  assert.equal(posed.parameters.pigmentation?.melanin, 0);
  const author: ReturnType<typeof AutoMovieHumanParameters.restore> =
    AutoMovieHumanParameters.restore(posed.author.identity);
  const estimate: ReturnType<typeof AutoMovieHumanParameters.restoreBodyEstimate> =
    AutoMovieHumanParameters.restoreBodyEstimate(posed.estimate.identity);
  assert.ok(author.success && estimate.success && estimate.value.prior);
  const replay: ReturnType<typeof AutoMovieHumanParameters.resolve> =
    AutoMovieHumanParameters.resolve(author.value.parameters, estimate.value.prior);
  assert.ok(replay.success);
  assert.equal(replay.value.author.identity, posed.author.identity);
  assert.equal(replay.value.estimate.identity, posed.estimate.identity);
  assert.equal(replay.value.pose, undefined);
  const pair: ReturnType<typeof AutoMovieHumanParameters.replay> =
    AutoMovieHumanParameters.replay(posed.author.identity, posed.estimate.identity);
  assert.ok(pair.success);
  assert.deepEqual(pair.value, neutral);
  const tampered: string = JSON.stringify({ ...JSON.parse(posed.estimate.identity), policy: -1 });
  assert.equal(AutoMovieHumanParameters.replay(posed.author.identity, tampered).success, false);
});

test("independent invalid sites and pose controls are reported together in order and leave a person", (): void => {
  const input: IAutoMovieHumanParametersSchema = createHumanParameterExample();
  input.body.anatomy = { stature: NaN, waistBreadth: 300, waistDepth: 200, waistCircumference: 700 };
  input.head.nasalBridgeLength = 29;
  input.pose = {
    head: { jaw: { opening: Infinity, lateralExcursion: 26 }, tongue: { press: -1 } },
    legs: { left: {}, right: { knee: { flexion: 145 } } },
  };
  const result: ReturnType<typeof AutoMovieHumanParameters.resolve> =
    AutoMovieHumanParameters.resolve(input, { type: "bmi", bmi: 0, ageYears: 30 });
  assert.equal(result.success, false);
  assert.ok(result.value);
  assert.equal(result.value.estimate.prior, null);
  assert.deepEqual(result.value.estimate.inferred, []);
  // The tape stays with the breadth, which the order names before the depth.
  assert.deepEqual(result.value.author.parameters.body.anatomy, { waistCircumference: 700, waistBreadth: 300 });
  assert.deepEqual(result.value.pose, {
    head: { jaw: { lateralExcursion: 25 }, tongue: { press: 0 } },
    legs: { left: {}, right: { knee: { flexion: HUMAN_RIG_CONTROLS_ANGLES.get("legs.right.knee.flexion")!.maximum } } },
  });
  assert.deepEqual(result.errors.map((error: IAutoMovieHumanError): string => error.path), [
    "$.body.anatomy.stature", "$.body.anatomy.waistCircumference", "$.prior.bmi",
    "$.head.nasalBridgeLength", "$.pose.head.jaw.opening", "$.pose.head.jaw.lateralExcursion",
    "$.pose.head.tongue.press", "$.pose.legs.right.knee.flexion",
  ]);
});
