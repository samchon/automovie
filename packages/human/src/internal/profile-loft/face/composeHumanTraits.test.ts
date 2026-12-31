import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieGeneratorInputs,
  IAutoMovieHumanDesign,
  IAutoMovieHumanParameters,
  IAutoMovieHumanParts,
  IAutoMovieHumanTusk,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanModel, AutoMovieHumanParameters, type IAutoMovieHumanPartFactories } from "../../../index";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { prepareHumanTusk } from "../../head/mouth-construction/prepareHumanTusk";
import { humanMouthAccuracy } from "../../head/mouth/humanMouthAccuracy";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { applyHumanEarPlate } from "./applyHumanEarPlate";
import { layHumanFace } from "./layHumanFace";
import { prepareHumanFeatures } from "./prepareHumanFeatures";
import { shapeHumanEar } from "./shapeHumanEar";

const factories: IAutoMovieHumanPartFactories = { features: {
  ridge: {
    region: "brow", revision: "1",
    prepare({ anatomical, selection }: IAutoMovieHumanPartFactories.IFeatureInput<"brow">): IAutoMovieHumanPartFactories.IFeatureParts["brow"] {
      const shape: ReturnType<typeof anatomical> = anatomical();
      const ridge: NonNullable<typeof shape.browRidge> = shape.browRidge!;
      return { ...shape, browRidge: { ...ridge, height: ridge.height * selection.profile![0]! } };
    },
  },
  arch: {
    region: "jaw", revision: "1",
    prepare({ anatomical, selection }: IAutoMovieHumanPartFactories.IFeatureInput<"jaw">): IAutoMovieHumanPartFactories.IFeatureParts["jaw"] {
      const shape: ReturnType<typeof anatomical> = anatomical();
      return { ...shape, intermolarWidth: shape.mandibularWidth * selection.profile![0]! };
    },
  },
} };

function ear(length: number, sweep: number, droop: number): IAutoMovieHumanParts.IEar {
  return { factory: "anatomical", revision: "1", plate: {
    length, sweep, droop, rootWidth: 55, taper: 0.6, tipCurvature: 0.25,
  } };
}

function crown(side: "left" | "right", exposedLength: number): IAutoMovieHumanTusk {
  return { root: `lower.${side}.canine`, exposedLength, splay: 60, curvature: -60, taper: 0.55, opening: "part" };
}

/** Every kind of trait at once: body and jaw proportions, two authored features, one ear up and one down, two unlike tusks. */
const design: IAutoMovieHumanDesign = {
  targets: [
    { name: "jawWidth", reference: "neutral", ratio: 1.05 },
    { name: "shoulderBreadth", reference: "neutral", ratio: 1.08 },
    { name: "pelvisBreadth", reference: "neutral", ratio: 1.06 },
    { name: "handBreadth", reference: "neutral", ratio: 1.07 },
    { name: "inseam", reference: "neutral", ratio: 0.96 },
    { name: "forearmLength", reference: "neutral", ratio: 0.95 },
  ],
  parts: {
    ears: { left: ear(82, 27, -24), right: ear(68, 18, 39) },
    features: [
      { region: "brow", factory: "ridge", revision: "1", profile: [1.2] },
      { region: "jaw", factory: "arch", revision: "1", profile: [0.45] },
    ],
    tusks: [crown("left", 16), crown("right", 24)],
  },
};

test("traits of every kind on one person keep their own dimensions and attachments", (): void => {
  const { params, mass } = HUMAN_TEST_PEOPLE.largeMan;
  const prior: Parameters<typeof AutoMovieHumanParameters.resolve>[1] = { type: "mass", ageYears: 34, massKg: mass } as const;
  const parameters: IAutoMovieHumanParameters = { ...params, design };
  const resolved: ReturnType<typeof AutoMovieHumanParameters.resolve> = AutoMovieHumanParameters.resolve(parameters, prior, factories);
  assert.ok(resolved.success);
  const { author, estimate, measures, parameters: effective, proportions } = resolved.value;
  assert.deepEqual(author.parameters.design, design);
  assert.deepEqual(AutoMovieHumanParameters.replay(author.identity, estimate.identity, factories).value, resolved.value);
  // A limb's target has a row on each side.
  assert.deepEqual(new Set(proportions!.map(({ name }): string => name)), new Set(design.targets!.map(({ name }): string => name)));
  for (const row of proportions!) assert.equal(row.achievedMm, row.requestedMm);

  const human: IAutoMovieGeneratorInputs["human"] = { type: "human", id: "actor", parameters, prior } as const;
  const skin: IAutoMovieGeneratorInputs["skin"] = { type: "skin", id: "drawing", detail: "draw", human } as const;
  let admissions: number = 0;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({
    modelFactories: { human: factories },
    observe: (event) => {
      if (event.name === "human.admittedParameters" && event.type === "service") ++admissions;
    },
  });
  try {
    const result: ReturnType<typeof compiler.model.product<[typeof skin, { type: "skinPreparation" }]>> = compiler.model.product(skin, { type: "skinPreparation" });
    assert.ok(result.success);
    const preparation: typeof result.value = result.value;
    assert.ok(AutoMovieHumanModel.verifyPreparation(preparation, AutoMovieCompiler.digest, factories));
    // Without the factory of one trait nobody can vouch for the whole.
    assert.ok(!AutoMovieHumanModel.verifyPreparation(preparation, AutoMovieCompiler.digest, { features: { ridge: factories.features!.ridge! } }));
    assert.deepEqual(preparation.parameters.design?.parts, design.parts);
    assert.equal(preparation.parameters.head.mandibularWidth, effective.head.mandibularWidth);

    // A different ear plate changes the drawing even after the jaw profile
    // was consumed. Both preparations keep the same body stations.
    const again = () => compiler.model.product(skin, { type: "skinPreparation" });
    assert.equal(admissions, 1);
    assert.deepEqual(again(), result);
    assert.equal(admissions, 2);
    const partsWithEar = { ...design.parts, ears: { ...design.parts!.ears, right: ear(69, 18, 39) } };
    const changed = compiler.model.product({
      ...skin, human: { ...human, parameters: { ...parameters, design: { ...design, parts: partsWithEar } } },
    }, { type: "skinPreparation" });
    assert.ok(changed.success);
    assert.equal(admissions, 3);
    assert.notEqual(changed.value.identity, preparation.identity);
    assert.deepEqual(changed.value.parameters.design?.parts, partsWithEar);
    assert.deepEqual(changed.value.bind, preparation.bind);
    assert.deepEqual(again(), result);
    assert.equal(admissions, 4);

    const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(effective);
    const identity: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(effective, measures);
    const accuracy: number = preparation.construction.accuracy;
    const parts: IAutoMovieHumanParts = effective.design!.parts!;
    // The jaw's trait has become a measure of the person, and the brow's is still to be drawn.
    assert.deepEqual(parts.features, [design.parts!.features![0]]);
    assert.equal(identity.face.mouth.dentition?.intermolarWidth, identity.mandibularWidth * 0.45);

    const features: ReturnType<typeof prepareHumanFeatures> = prepareHumanFeatures(parts.features, factories, joints, measures, identity, accuracy * 1000, []);
    const laid: ReturnType<typeof layHumanFace> = layHumanFace(joints, measures, identity, layHumanTestNeck(joints, measures, identity), [], undefined, features);
    for (const side of ["left", "right"] as const) {
      const { plate }: IAutoMovieHumanParts.IEar = design.parts!.ears![side]!;
      const shell: ReturnType<typeof applyHumanEarPlate> = applyHumanEarPlate(shapeHumanEar(laid.head, identity.earPair[side]), plate!);
      assert.deepEqual(shell.place([0, 0, 0]), laid.head.tragion);
      assert.equal(shell.place(shell.edge(0.25))[1] < laid.head.tragion[1], plate!.droop > 0);
    }

    const { mouth } = registerHumanSkinFace(laid, joints, measures.sex, accuracy, identity.face.mouth.dentition, [], features);
    assert.deepEqual(mouth.jaw, [joints.jaw![2], joints.jaw![1]]);
    assert.equal(parts.tusks!.length, 2);
    for (const tusk of parts.tusks!) {
      const root: typeof mouth.teeth[number] = mouth.teeth.find(({ name }: typeof mouth.teeth[number]): boolean => name === tusk.root)!;
      const arc: ReturnType<typeof prepareHumanTusk> = prepareHumanTusk(root, tusk, humanMouthAccuracy(accuracy), []);
      assert.ok(arc);
      assert.deepEqual(arc.section(0).centre, root.neck);
    }
  } finally {
    compiler.close();
  }
});
