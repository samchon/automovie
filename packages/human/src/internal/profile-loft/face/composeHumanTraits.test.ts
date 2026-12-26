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

import { AutoMovieHumanModel, AutoMovieHumanParameters as Human, type IAutoMovieHumanPartFactories as Factories } from "../../../index";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { prepareHumanTusk } from "../../head/mouth-construction/prepareHumanTusk";
import { humanMouthAccuracy } from "../../head/mouth/humanMouthAccuracy";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTrunk } from "../limb/layHumanTrunk";
import { applyHumanEarPlate } from "./applyHumanEarPlate";
import { layHumanFace } from "./layHumanFace";
import { prepareHumanFeatures } from "./prepareHumanFeatures";
import { shapeHumanEar } from "./shapeHumanEar";

const factories: Factories = { features: {
  ridge: {
    region: "brow", revision: "1",
    prepare({ anatomical, selection }: Factories.IFeatureInput<"brow">): Factories.IFeatureParts["brow"] {
      const shape: ReturnType<typeof anatomical> = anatomical();
      const ridge: NonNullable<typeof shape.browRidge> = shape.browRidge!;
      return { ...shape, browRidge: { ...ridge, height: ridge.height * selection.profile![0]! } };
    },
  },
  arch: {
    region: "jaw", revision: "1",
    prepare({ anatomical, selection }: Factories.IFeatureInput<"jaw">): Factories.IFeatureParts["jaw"] {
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

function face(ridge: number, width: number, length: number): IAutoMovieHumanDesign {
  return {
    targets: [{ name: "jawWidth", reference: "neutral", ratio: width }],
    parts: {
      features: [
        { region: "brow", factory: "ridge", revision: "1", profile: [ridge] },
        { region: "jaw", factory: "arch", revision: "1", profile: [0.45] },
      ],
      tusks: [crown("left", length), crown("right", length)],
    },
  };
}

const long: IAutoMovieHumanParts.IEar = ear(68, 12, -18);
const swept: IAutoMovieHumanParts.IEar = ear(82, 27, -24);
const hanging: IAutoMovieHumanParts.IEar = ear(68, 18, 39);
const compact: readonly IAutoMovieHumanDesign.ITarget[] = [
  { name: "inseam", reference: "neutral", ratio: 0.96 },
  { name: "forearmLength", reference: "neutral", ratio: 0.95 },
];
const stout: readonly IAutoMovieHumanDesign.ITarget[] = [
  { name: "shoulderBreadth", reference: "neutral", ratio: 1.08 },
  { name: "pelvisBreadth", reference: "neutral", ratio: 1.06 },
  { name: "handBreadth", reference: "neutral", ratio: 1.07 },
];
const mixed: IAutoMovieHumanDesign = {
  targets: compact, parts: { ears: { right: hanging }, tusks: [crown("left", 16)] },
};

const designs: Readonly<Record<string, IAutoMovieHumanDesign>> = {
  elf: { parts: { ears: { left: long, right: long } } },
  faerie: { parts: { ears: { left: swept, right: swept } } },
  goblin: { parts: { ears: { left: long, right: hanging } } },
  orc: face(1.1, 1.02, 16),
  ogre: face(1.2, 1.05, 24),
  troll: face(1.3, 1.08, 34),
  dwarf: { targets: [...stout, ...compact] },
  halfling: { targets: compact },
  mixed,
};

test.each(["smallWoman", "largeMan"] as const)("trait combinations retain their own dimensions and attachments on %s", (name: "smallWoman" | "largeMan"): void => {
  const { params, mass } = HUMAN_TEST_PEOPLE[name];
  const prior: Parameters<typeof Human.resolve>[1] = { type: "mass", ageYears: 34, massKg: mass } as const;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({ modelFactories: { human: factories } });
  const identities: Set<string> = new Set<string>();
  try {
    for (const [label, design] of Object.entries(designs)) {
      const parameters: IAutoMovieHumanParameters = { ...params, design };
      const resolved: ReturnType<typeof Human.resolve> = Human.resolve(parameters, prior, factories);
      assert.ok(resolved.success, label);
      const { author, estimate, measures, parameters: effective } = resolved.value;
      assert.deepEqual(author.parameters.design, design);
      assert.deepEqual(Human.replay(author.identity, estimate.identity, factories).value, resolved.value);
      for (const row of resolved.value.proportions ?? []) assert.equal(row.achievedMm, row.requestedMm, label);
      const human: IAutoMovieGeneratorInputs["human"] = { type: "human", id: "actor", parameters, prior } as const;
      const skin: IAutoMovieGeneratorInputs["skin"] = { type: "skin", id: "drawing", detail: "draw", human } as const;
      const result: ReturnType<typeof compiler.model.product<[typeof skin, { type: "skinPreparation" }]>> = compiler.model.product(skin, { type: "skinPreparation" });
      assert.ok(result.success, label);
      const preparation: typeof result.value = result.value;
      identities.add(preparation.identity);
      assert.ok(AutoMovieHumanModel.verifyPreparation(preparation, AutoMovieCompiler.digest, factories));
      assert.deepEqual(preparation.parameters.design?.parts, design.parts);
      assert.equal(preparation.parameters.head.mandibularWidth, effective.head.mandibularWidth);
      const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(effective);
      const identity: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(effective, measures);
      const accuracy: number = preparation.construction.accuracy;
      const parts: IAutoMovieHumanParts | undefined = effective.design?.parts;
      const features: ReturnType<typeof prepareHumanFeatures> = prepareHumanFeatures(parts?.features, factories, joints, measures, identity, accuracy * 1000, []);
      const laid: ReturnType<typeof layHumanFace> = layHumanFace(joints, measures, identity, layHumanTrunk(joints, measures).neck, [], undefined, features);
      for (const side of ["left", "right"] as const) {
        const plate: IAutoMovieHumanParts.IEar["plate"] = design.parts?.ears?.[side]?.plate;
        if (!plate) continue;
        const shell: ReturnType<typeof applyHumanEarPlate> = applyHumanEarPlate(shapeHumanEar(laid.head, identity.earPair[side]), plate);
        assert.deepEqual(shell.place([0, 0, 0]), laid.head.tragion);
        assert.equal(shell.place(shell.edge(0.25))[1] < laid.head.tragion[1], plate.droop > 0);
      }
      if (!parts?.tusks) continue;
      const { mouth } = registerHumanSkinFace(laid, joints, measures.sex, accuracy, identity.face.mouth.dentition, [], features);
      assert.deepEqual(mouth.jaw, [joints.jaw![2], joints.jaw![1]]);
      if (design.parts?.features) {
        assert.deepEqual(parts.features, [design.parts.features[0]]);
        assert.equal(identity.face.mouth.dentition?.intermolarWidth, identity.mandibularWidth * 0.45);
        assert.ok(!AutoMovieHumanModel.verifyPreparation(preparation, AutoMovieCompiler.digest, {
          features: { ridge: factories.features!.ridge! },
        }));
      }
      for (const tusk of parts.tusks) {
        const root: typeof mouth.teeth[number] = mouth.teeth.find(({ name }: typeof mouth.teeth[number]): boolean => name === tusk.root)!;
        const arc: ReturnType<typeof prepareHumanTusk> = prepareHumanTusk(root, tusk, humanMouthAccuracy(accuracy), []);
        assert.ok(arc);
        assert.deepEqual(arc.section(0).centre, root.neck);
      }
    }
    assert.equal(identities.size, Object.keys(designs).length);
  } finally {
    compiler.close();
  }
});
