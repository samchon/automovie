import assert from "node:assert/strict";

import type { IAutoMovieHumanError, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";

test("the stylion tape constrains a skin caliper independently of the bony wrist", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.body.anatomy = { wristCircumference: 150, wristBreadth: 80 };
  assert.ok(AutoMovieHumanParameters.admit(input).success);
  input.body.anatomy.wristSkinBreadth = 80;
  assert.equal(AutoMovieHumanParameters.admit(input).success, false);
});

test("compares nasal distances at the same three landmarks", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.head.nasalBridgeLength = 29;
  const result: ReturnType<typeof AutoMovieHumanParameters.admit> =
    AutoMovieHumanParameters.admit(input);
  assert.equal(result.success, false);
  assert.equal(result.errors[0]!.path, "$.head.nasalBridgeLength");
  input.head.nasalBridgeLength = 52;
  assert.ok(AutoMovieHumanParameters.admit(input).success);
});

test("preserves supplied zero and detaches shared bilateral inputs", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.head.earPair.left = input.head.earPair.right;
  const omitted: ReturnType<typeof AutoMovieHumanParameters.admit> =
    AutoMovieHumanParameters.admit(input);
  assert.ok(omitted.success);
  input.head.glabellaAboveNasion = -0;
  const supplied: ReturnType<typeof AutoMovieHumanParameters.admit> =
    AutoMovieHumanParameters.admit(input);
  assert.ok(supplied.success);
  assert.notEqual(supplied.value.identity, omitted.value.identity);
  const head: IAutoMovieHumanParameters["head"] = supplied.value.parameters.head;
  assert.equal(head.glabellaAboveNasion, 0);
  assert.notEqual(head.earPair.left, head.earPair.right);
});

test("lists invalid measurements in declaration order and leaves the input alone", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.head.face.intercanthalWidth = 0;
  input.body.anatomy.stature = 0;
  const result: ReturnType<typeof AutoMovieHumanParameters.admit> =
    AutoMovieHumanParameters.admit(input);
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map((error: IAutoMovieHumanError): string => error.path), [
    "$.body.anatomy.stature",
    "$.head.face.intercanthalWidth",
  ]);
  assert.equal(input.body.anatomy.stature, 0);
  // A length of 0 is no measure. The optional one is left out and the average stands in for the required one.
  assert.equal(result.value?.parameters.body.anatomy.stature, undefined);
  assert.ok(result.value!.parameters.head.face.intercanthalWidth > 20);
});

test("requires a shared tape to enclose its calipers and a proper subarc", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.body.anatomy = {
    waistBreadth: 300,
    waistDepth: 200,
    waistCircumference: 700,
    posteriorCrotchLength: 400,
    crotchLength: 400,
  };
  const result: ReturnType<typeof AutoMovieHumanParameters.admit> =
    AutoMovieHumanParameters.admit(input);
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map((error: IAutoMovieHumanError): string => error.path), [
    "$.body.anatomy.waistCircumference",
    "$.body.anatomy.posteriorCrotchLength",
  ]);
  input.body.anatomy.crotchLength = 600;
  input.body.anatomy.waistCircumference = 1001;
  assert.equal(AutoMovieHumanParameters.admit(input).success, false);
  input.body.anatomy.waistCircumference = 800;
  assert.ok(AutoMovieHumanParameters.admit(input).success);
  delete input.body.anatomy.waistDepth;
  input.body.anatomy.waistCircumference = 600;
  assert.equal(AutoMovieHumanParameters.admit(input).success, false);
});

test("requires every place of the body below those above it", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  for (const [anatomy, paths] of [
    [{ stature: 1700, inseam: 1800 }, ["inseam"]],
    [{ stature: 1700, waistHeight: 1000, midpatellaHeight: 1000 }, ["midpatellaHeight"]],
    [{ stature: 1700, acromialHeight: 1400, waistHeight: 1100, calfHeight: 350 }, []],
    [{ chestCircumference: 900, chestBreadth: 500 }, ["chestCircumference"]],
    [{ forearmCircumference: 240, forearmBreadth: 130 }, ["forearmCircumference"]],
    [{ forearmCircumference: 240, forearmBreadth: 82, forearmDepth: 68 }, []],
  ] as const) {
    input.body.anatomy = { ...anatomy };
    const result: ReturnType<typeof AutoMovieHumanParameters.admit> = AutoMovieHumanParameters.admit(input);
    const errors: readonly IAutoMovieHumanError[] = result.success ? [] : result.errors;
    assert.deepEqual(errors.map(({ path }): string => path), paths.map((key): string => `$.body.anatomy.${key}`));
  }
});

test("reports every independent relation in field order using a single read", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  let reads: number = 0;
  input.body.anatomy = {
    stature: 0, waistBreadth: 300, waistDepth: 200,
    get waistCircumference(): number {
      ++reads;
      return 700;
    },
    wristCircumference: 140, wristSkinBreadth: 0,
    crotchLength: 400, posteriorCrotchLength: 430,
  };
  input.head.tragionNasionDepth = 70;
  input.head.tragionSubnasaleDepth = 121;
  input.head.tragionGnathionDepth = 186;
  input.head.nasalBridgeLength = 29;
  input.head.upperFacialHeight = 90;
  input.head.upperLipHeight = 20;
  input.head.face.intercanthalWidth = 0;
  const result: ReturnType<typeof AutoMovieHumanParameters.admit> =
    AutoMovieHumanParameters.admit(input);
  assert.equal(result.success, false);
  assert.equal(reads, 1);
  assert.deepEqual(result.errors.map((error: IAutoMovieHumanError): string[] => [error.path, error.kind]), [
    ["$.body.anatomy.stature", "measurement"],
    ["$.body.anatomy.waistCircumference", "constraint"],
    ["$.body.anatomy.wristSkinBreadth", "measurement"],
    ["$.body.anatomy.posteriorCrotchLength", "constraint"],
    ["$.head.tragionSubnasaleDepth", "constraint"],
    ["$.head.tragionGnathionDepth", "constraint"],
    ["$.head.nasalBridgeLength", "constraint"],
    ["$.head.upperFacialHeight", "constraint"],
    ["$.head.face.intercanthalWidth", "measurement"],
  ]);
});

test("triangle findings follow declaration order even when every length is in range", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.head.tragionNasionDepth = 70;
  input.head.tragionSubnasaleDepth = 121;
  input.head.nasalBridgeLength = 29;
  const result: ReturnType<typeof AutoMovieHumanParameters.admit> =
    AutoMovieHumanParameters.admit(input);
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map((error: IAutoMovieHumanError): string => error.path), [
    "$.head.tragionSubnasaleDepth", "$.head.nasalBridgeLength",
  ]);
});

test("accepts closed triangle bounds and ignores missing sides", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  // Distances 50 and 19 mm permit both collinear orderings.
  for (const [distance, valid] of [[30, false], [31, true], [69, true], [70, false]] as const) {
    input.head.nasalBridgeLength = distance;
    assert.equal(AutoMovieHumanParameters.admit(input).success, valid);
  }
  input.head.nasalBridgeLength = 31;
  input.head.upperFacialHeight = 85;
  assert.ok(AutoMovieHumanParameters.admit(input).success);
  input.head.upperLipHeight = 34;
  assert.equal(AutoMovieHumanParameters.admit(input).success, false);
  input.head.upperLipHeight = 35;
  assert.ok(AutoMovieHumanParameters.admit(input).success);
});

test("closes both taut tape endpoints and excludes zero depth for a lone caliper", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  // A 300 by 400 mm box admits the 250 mm sided diamond and the rectangle.
  for (const [girth, valid] of [[999, false], [1000, true], [1400, true], [1401, false]] as const) {
    input.body.anatomy = { waistCircumference: girth, waistBreadth: 300, waistDepth: 400 };
    assert.equal(AutoMovieHumanParameters.admit(input).success, valid);
  }
  input.body.anatomy = { wristDepth: 45, wristCircumference: 90 };
  assert.equal(AutoMovieHumanParameters.admit(input).success, false);
  input.body.anatomy.wristCircumference = 91;
  assert.ok(AutoMovieHumanParameters.admit(input).success);
});

test("a faulty person is admitted mended and decodes again without a finding", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  // The box of 300 by 200 mm holds no tape of 700 mm.
  input.body.anatomy = {
    sex: "male", stature: Number.NaN, waistCircumference: 700, waistBreadth: 300, waistDepth: 200,
    crotchLength: 400, posteriorCrotchLength: 430,
  };
  input.head.faceHeight = Number.POSITIVE_INFINITY;
  input.head.nasalBridgeLength = 29;
  input.head.upperFacialHeight = 90;
  input.head.upperLipHeight = 20;
  const result: ReturnType<typeof AutoMovieHumanParameters.admit> = AutoMovieHumanParameters.admit(input);
  assert.equal(result.success, false);
  assert.ok(result.value);
  const { body: { anatomy }, head }: Readonly<IAutoMovieHumanParameters> = result.value.parameters;
  // The tape comes first and stays. It holds the breadth alone, so only the depth goes.
  assert.deepEqual(anatomy, { sex: "male", waistCircumference: 700, waistBreadth: 300, crotchLength: 400 });
  // Infinity is no measure. The average man of the survey stands in.
  assert.equal(head.faceHeight, 127.19);
  assert.equal(head.nasalBridgeLength, undefined);
  assert.equal(head.upperFacialHeight, 90);
  assert.equal(head.upperLipHeight, undefined);
  const again: ReturnType<typeof AutoMovieHumanParameters.decode> =
    AutoMovieHumanParameters.decode(result.value.identity, "auto");
  assert.ok(again.success);
  assert.equal(again.value.identity, result.value.identity);
});
