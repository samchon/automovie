import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieGeneratorInputs, IAutoMovieHumanDesign, IAutoMovieHumanParameters, IAutoMovieHumanParts } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters, type IAutoMovieHumanPartFactories } from "../../index";
import { humanBodyLawPrepareSources } from "../body-anatomy/body-law/humanBodyLawPrepareSources";

const prior = { type: "mass", ageYears: 34, massKg: 68 } as const;

const jaw: IAutoMovieHumanParts.IFeature = { region: "jaw", factory: "wide", revision: "1" } as const;
const parts: IAutoMovieHumanParts = { features: [jaw] };

test.each(["base", "targets"] as const)("Human design keeps the achieved jaw width from %s", (group: "base" | "targets"): void => {
  const { parameters } = AutoMovieHumanParameters.fromRecord({ sex: "female" });
  const width: number = parameters.head.mandibularWidth + 2;
  const factories: IAutoMovieHumanPartFactories = { features: { wide: {
    region: "jaw", revision: "1", prepare: ({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"jaw">): IAutoMovieHumanPartFactories.IFeatureParts["jaw"] => ({ ...anatomical(), mandibularWidth: width + 3 }),
  } } };
  const design: IAutoMovieHumanDesign = { parts, [group]: [{ name: "jawWidth", mm: width }] };
  const resolved: ReturnType<typeof AutoMovieHumanParameters.resolve> = AutoMovieHumanParameters.resolve({ ...parameters, design }, prior, factories);
  assert.ok(resolved.success);
  assert.equal(resolved.value.proportions![0]!.achievedMm, width);
  assert.equal(resolved.value.parameters.head.mandibularWidth, width);
  assert.deepEqual(resolved.warnings?.filter(({ path }: NonNullable<typeof resolved.warnings>[number]): boolean => path.startsWith("$.design")).map(({ path }: NonNullable<typeof resolved.warnings>[number]): string => path),
    ["$.design.parts.features.0"]);
});

test("Human design keeps only active ratio references to the jaw", (): void => {
  const { parameters } = AutoMovieHumanParameters.fromRecord({ sex: "female" });
  const width: number = parameters.head.mandibularWidth;
  const factories: IAutoMovieHumanPartFactories = { features: { wide: {
    region: "jaw", revision: "1", prepare: ({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"jaw">): IAutoMovieHumanPartFactories.IFeatureParts["jaw"] => ({ ...anatomical(), mandibularWidth: width + 3 }),
  } } };
  const base: IAutoMovieHumanDesign.ITarget[] = [{ name: "noseProjection", reference: "jawWidth", ratio: 0.18 }] as const;
  const explicit: IAutoMovieHumanDesign.ITarget[] = [{ name: "noseProjection", mm: 17 }] as const;
  for (const targets of [explicit, undefined]) {
    const resolved: ReturnType<typeof AutoMovieHumanParameters.resolve> = AutoMovieHumanParameters.resolve({ ...parameters, design: { parts, base, targets } }, prior, factories);
    assert.ok(resolved.success);
    const { head } = resolved.value.parameters;
    assert.equal(head.mandibularWidth, targets ? width + 3 : width);
    assert.equal(head.face.nose.protrusion, targets ? 17 : head.mandibularWidth * 0.18);
  }
});

test("Human design registers a resolved jaw, dental arch and globes without applying their profiles twice", (): void => {
  const { parameters } = AutoMovieHumanParameters.fromRecord({ sex: "male" });
  const features: readonly IAutoMovieHumanParts.IFeature[] = [jaw, { ...jaw, region: "teeth", factory: "arch" }, { ...jaw, region: "globe", factory: "large" }] as const;
  const authored: IAutoMovieHumanParameters = { ...parameters, design: { parts: { features } } };
  const calls: string[] = [];
  const factories: IAutoMovieHumanPartFactories = { features: {
    wide: { region: "jaw", revision: "1", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"jaw">): IAutoMovieHumanPartFactories.IFeatureParts["jaw"] {
      calls.push("jaw");
      const shape: ReturnType<typeof anatomical> = anatomical();
      return { ...shape, mandibularWidth: shape.mandibularWidth + 3 };
    } },
    arch: { region: "teeth", revision: "1", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"teeth">): IAutoMovieHumanPartFactories.IFeatureParts["teeth"] {
      calls.push("teeth");
      const shape: ReturnType<typeof anatomical> = anatomical();
      return { ...shape, intermolarWidth: (shape.intermolarWidth ?? 48) + 1 };
    } },
    large: { region: "globe", revision: "1", prepare({ anatomical, side }: IAutoMovieHumanPartFactories.IFeatureInput<"globe">): IAutoMovieHumanPartFactories.IFeatureParts["globe"] {
      calls.push("globe." + side);
      const shape: ReturnType<typeof anatomical> = anatomical();
      return { ...shape, diameter: (shape.diameter ?? 24) + 1 };
    } },
  } };
  const result: ReturnType<typeof AutoMovieHumanParameters.resolve> = AutoMovieHumanParameters.resolve(authored, prior, factories);
  assert.ok(result.success);
  assert.deepEqual(calls, ["jaw", "teeth", "globe.left", "globe.right"]);
  const { author, estimate, parameters: projected } = result.value;
  assert.deepEqual(author.parameters.design, authored.design);
  assert.deepEqual(AutoMovieHumanParameters.replay(author.identity, estimate.identity, factories).value, result.value);
  calls.length = 0;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({ modelFactories: { human: factories } });
  try {
    const skin: IAutoMovieGeneratorInputs["skin"] = { type: "skin", id: "skin", detail: "draw",
      human: { type: "human", id: "actor", parameters: structuredClone(projected) } } as const;
    const registered: ReturnType<typeof compiler.model.product<[typeof skin, { type: "skinPreparation" }]>> = compiler.model.product(skin, { type: "skinPreparation" });
    assert.ok(registered.success);
    assert.deepEqual(calls, []);
    assert.deepEqual(registered.value.parameters.head, projected.head);
  } finally {
    compiler.close();
  }
});

// Editable drawing instructions. The generator sees only dimensions and relationships.
const sketches = {
  anime: [
    { name: "eyeOpening", reference: "faceHeight", ratio: 0.108 },
    { name: "noseProjection", reference: "neutral", ratio: 0.87 },
  ],
  comic: [
    { name: "jawWidth", reference: "faceWidth", ratio: 0.77 },
    { name: "handLength", reference: "neutral", ratio: 1.12 },
  ],
  chibi: [
    { name: "headHeight", reference: "stature", ratio: 0.24 },
    { name: "inseam", reference: "neutral", ratio: 0.8 },
    { name: "forearmLength", reference: "neutral", ratio: 0.78 },
  ],
  heroic: [
    { name: "shoulderBreadth", reference: "stature", ratio: 0.25 },
    { name: "pelvisBreadth", reference: "neutral", ratio: 1.06 },
    { name: "upperArmLength", reference: "neutral", ratio: 1.07 },
  ],
  caricature: [
    { name: "footLength", reference: "stature", ratio: 0.18 },
    { name: "noseProjection", reference: "neutral", ratio: 1.22 },
    { name: "trunkLength", reference: "neutral", ratio: 0.98 },
  ],
} as const satisfies Record<string, readonly IAutoMovieHumanDesign.ITarget[]>;

test.each([
  ["female", 1540, 331],
  ["male", 1860, 435],
] as const)("Human design preserves the source of a %s adult through replay", (sex, stature, breadth): void => {
  const { parameters } = AutoMovieHumanParameters.fromRecord({ sex, measures: { stature, biacromialBreadth: breadth } });
  const original = structuredClone(parameters);
  const neutral = AutoMovieHumanParameters.resolve(parameters, prior);
  assert.ok(neutral.success);
  assert.ok(!Object.hasOwn(neutral.value, "proportions"));
  for (const targets of Object.values(sketches)) {
    const person = { ...parameters, design: { targets } };
    const result = AutoMovieHumanParameters.resolve(person, prior);
    assert.ok(result.success);
    const { value } = result;
    assert.deepEqual(value.estimate, neutral.value.estimate);
    assert.deepEqual(value.author.parameters, person);
    assert.equal(value.parameters.design, undefined);
    assert.equal(value.measures.stature, stature);
    assert.ok(value.proportions?.length);
    for (const row of value.proportions) assert.equal(row.achievedMm, row.requestedMm);
    const admitted = AutoMovieHumanParameters.decode(JSON.stringify(person));
    assert.ok(admitted.success);
    assert.deepEqual(admitted.value, value.author);
    const replay = AutoMovieHumanParameters.replay(value.author.identity, value.estimate.identity);
    assert.ok(replay.success);
    assert.deepEqual(replay.value, value);
    const { headJoints: { crown, chin } } = humanBodyLawPrepareSources(value.parameters);
    // Subtracting the chin from the crown loses a few ulps of standing height.
    assert.ok(nclose(crown[1] - chin[1], value.parameters.head.height, 1e-9));
    if (targets === sketches.chibi) {
      assert.equal(value.parameters.head.height, stature * 0.24);
      assert.equal(value.parameters.head.cephalicIndex, original.head.cephalicIndex);
    }
  }
  assert.deepEqual(parameters, original);
});

test("Human design pins outrank explicit sides and composed defaults", (): void => {
  const { parameters } = AutoMovieHumanParameters.fromRecord({ sex: "male", measures: { forearmLength: 267 } });
  const result = AutoMovieHumanParameters.resolve({ ...parameters, design: {
    base: [...sketches.comic, { name: "forearmLength", mm: 270 }],
    targets: [
      { name: "forearmLength", side: "left", mm: 253 },
      { name: "forearmLength", mm: 265 },
      { name: "handLength", reference: "forearmLength", ratio: 0.7 },
    ],
    pins: [{ name: "forearmLength", side: "right" }],
  } }, prior);
  assert.ok(result.success);
  const { arms, hands } = result.value.parameters.extremities!;
  assert.equal(arms!.left.forearmLength, 253);
  assert.equal(arms!.right.forearmLength, 267);
  assert.equal(hands!.left.handLength, 253 * 0.7);
  assert.equal(hands!.right.handLength, 267 * 0.7);
  assert.ok(result.warnings?.some(({ path, reason }) =>
    path === "$.design.targets.1" && reason.includes("$.design.pins.0")));
});

test("Human design names both cycle paths and keeps the independent eye", (): void => {
  const { parameters } = AutoMovieHumanParameters.fromRecord({ sex: "female" });
  const result = AutoMovieHumanParameters.resolve({ ...parameters, design: { targets: [
    { name: "handLength", reference: "forearmLength", ratio: 0.7 },
    { name: "forearmLength", reference: "handLength", ratio: 1.4 },
    { name: "eyeOpening", side: "left", mm: 13 },
  ] } }, prior);
  assert.ok(result.success);
  assert.equal(result.warnings?.filter(({ reason }) =>
    reason.includes("$.design.targets.0") && reason.includes("$.design.targets.1")).length, 4);
  const eyes = result.value.parameters.head.face.eyePair;
  assert.equal(eyes.left.palpebralFissureHeight, 13);
  assert.deepEqual(eyes.right, parameters.head.face.eyePair.right);
  for (const row of result.value.proportions!.slice(0, 4)) {
    assert.equal(row.achievedMm, row.neutralMm);
    assert.equal(row.requestedMm, undefined);
  }
  const invalid = AutoMovieHumanParameters.decode(JSON.stringify({ ...parameters, design: { targets: [
    { name: "noseProjection", side: "right", mm: 0 },
    { name: "handLength", mm: 200, ratio: 0.5, reference: "stature" },
  ] } }));
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map(({ path }) => path),
    ["$.design.targets.0.side", "$.design.targets.0.mm", "$.design.targets.1"]);
});

test("Human design keeps legal siblings of invalid and impossible lengths", (): void => {
  const { parameters } = AutoMovieHumanParameters.fromRecord({ sex: "female", measures: { stature: 1620 } });
  const design = { targets: [
    { name: "headHeight", mm: 2000 },
    { name: "faceHeight", mm: 9e307 },
    { name: "footLength", side: "left", mm: 240 },
    { name: "eyeOpening", side: "right", mm: 12 },
    { name: "handLength", side: "left", mm: 0 },
  ] } as const;
  const result = AutoMovieHumanParameters.resolve({ ...parameters, design }, prior);
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ path }) => path),
    ["$.design.targets.4.mm", "$.design.targets.0", "$.design.targets.1"]);
  const { value } = result;
  assert.equal(value.parameters.head.height, parameters.head.height);
  assert.equal(value.parameters.head.faceHeight, parameters.head.faceHeight);
  assert.equal(value.parameters.head.face.eyePair.right.palpebralFissureHeight, 12);
  assert.equal(value.parameters.extremities?.feet?.left.footLength, 240);
  assert.deepEqual(AutoMovieHumanParameters.replay(value.author.identity, value.estimate.identity).value, value);
});
