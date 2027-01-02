import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CAT_SPECIES } from "../../internal/templates/fauna/quadruped-anatomy/CAT_SPECIES";
import { DEER_SPECIES } from "../../internal/templates/fauna/quadruped-anatomy/DEER_SPECIES";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCat } from "../../templates/animals/AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "../../templates/animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "../../templates/animals/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "../../templates/animals/AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "../../templates/animals/AutoMovieArchetypeOx";
import { AutoMovieArchetypeHorse } from "../../templates/animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../../templates/animals/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "../../templates/animals/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../../templates/animals/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeQuadruped } from "../../templates/animals/AutoMovieArchetypeQuadruped";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { asPartCase } from "./internal/asPartCase";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";
import { QUADRUPED_INPUTS } from "./internal/QUADRUPED_INPUTS";

type Kind = AutoMovieArchetypeQuadruped.Kind;

const { mass: horseMass, ...horse } = QUADRUPED_INPUTS.horse;
const { mass: ponyMass, ...pony } = QUADRUPED_INPUTS.pony;
const { mass: donkeyMass, ...donkey } = QUADRUPED_INPUTS.donkey;
const { mass: muleMass, ...mule } = QUADRUPED_INPUTS.mule;
const { mass: dogMass, ...dog } = QUADRUPED_INPUTS.dog;
const { mass: oxMass, ...ox } = QUADRUPED_INPUTS.ox;
const { mass: camelMass, ...camel } = QUADRUPED_INPUTS.camel;
const specimens = {
  horse: { ...horse, massKg: horseMass },
  pony: { ...pony, massKg: ponyMass },
  donkey: { ...donkey, massKg: donkeyMass },
  mule: { ...mule, massKg: muleMass },
  dog: { ...dog, massKg: dogMass },
  ox: { ...ox, massKg: oxMass },
  camel: { ...camel, massKg: camelMass },
  cat: QUADRUPED_INPUTS.cat,
  deer: QUADRUPED_INPUTS.deer,
} satisfies Record<Kind, AutoMovieArchetypeQuadruped.IPartParams>;

const families: Readonly<Record<Kind, () => ReturnType<typeof AutoMovieArchetypeQuadruped.part>>> = {
  cat: () => AutoMovieArchetypeCat.part({}),
  dog: () => AutoMovieArchetypeDog.part({ massKg: QUADRUPED_INPUTS.dog.mass }),
  donkey: () => AutoMovieArchetypeDonkey.part(specimens.donkey),
  mule: () => AutoMovieArchetypeMule.part(specimens.mule),
  ox: () => AutoMovieArchetypeOx.part(specimens.ox),
  horse: () => AutoMovieArchetypeHorse.part(specimens.horse),
  pony: () => AutoMovieArchetypePony.part(specimens.pony),
  camel: () => AutoMovieArchetypeCamel.part(specimens.camel),
  deer: () => AutoMovieArchetypeDeer.part({}),
};

/**
 * Independent species signatures (mass and unique parts/sites) checked directly
 * against the compiled output so dispatch and direct cannot both be wrong.
 *
 * NOTE: The legacy `model.archetype === kind` assertion cannot currently be
 * checked on compiled part models because `packages/geometry/src/internal/
 * part-model/assemblePartModel.ts:758` hardcodes `archetype: "part-model"`.
 * Flagged for the `@automovie/geometry` owner.
 */
const EXPECTED_SPECIES: Readonly<Record<Kind, {
  readonly mass: number;
  readonly sites: readonly string[];
  readonly parts: readonly string[];
  readonly absentParts: readonly string[];
}>> = {
  cat: { mass: CAT_SPECIES.cohorts.adult.bareMass!, sites: [], parts: [], absentParts: ["hump", "leftAntler"] },
  dog: { mass: QUADRUPED_INPUTS.dog.mass, sites: [], parts: [], absentParts: ["hump", "leftAntler"] },
  donkey: { mass: AutoMovieArchetypeDonkey.REFERENCE.mass, sites: [], parts: [], absentParts: ["hump", "leftAntler"] },
  mule: { mass: AutoMovieArchetypeMule.REFERENCE.mass, sites: [], parts: [], absentParts: ["hump", "leftAntler"] },
  ox: { mass: AutoMovieArchetypeOx.REFERENCE.mass, sites: ["horns", "hind"], parts: [], absentParts: ["hump", "leftAntler"] },
  horse: { mass: EQUID_INPUTS.horse.mass, sites: [], parts: [], absentParts: ["hump", "leftAntler"] },
  pony: { mass: EQUID_INPUTS.pony.mass, sites: [], parts: [], absentParts: ["hump", "leftAntler"] },
  camel: { mass: 450, sites: [], parts: ["hump"], absentParts: ["leftAntler"] },
  deer: { mass: DEER_SPECIES.cohorts["boso-adult-male"].bareMass!, sites: [], parts: ["leftAntler", "rightAntler"], absentParts: ["hump"] },
};

describe("a four-legged animal of any kind", (): void => {
  for (const kind of AutoMovieArchetypeQuadruped.KINDS)
    test(`builds a ${kind} of its own kind`, (): void => {
      const dispatchPart = AutoMovieArchetypeQuadruped.part(specimens[kind]);
      const directPart = families[kind]();
      assert.deepEqual(dispatchPart, directPart, kind);

      const result = archetypeFamilyCompiler.model.compile(asPartCase(kind, dispatchPart, { seed: 3 }));
      assert.ok(
        result.success,
        result.success
          ? ""
          : result.errors.map(({ reason }) => reason).join("\n"),
      );
      const direct = requireArchetypeFixture(
        archetypeFamilyCompiler.model.compile(asPartCase(kind, directPart, { seed: 3 })),
      );
      const selected = result.value;
      const expected = EXPECTED_SPECIES[kind];
      assert.ok(selected.model.properties && Math.abs(selected.model.properties.mass - expected.mass) <= 1e-6, `${kind} mass`);
      const partIds = new Set(selected.model.parts.map(({ id }) => id));
      const siteIds = new Set(selected.model.affordances.map(({ id }) => id));
      for (const site of expected.sites) assert.ok(siteIds.has(site), `${kind} missing site ${site}`);
      for (const part of expected.parts) assert.ok([...partIds].some((id) => id.includes(part)), `${kind} missing part ${part}`);
      for (const absent of expected.absentParts) assert.ok(![...partIds].some((id) => id.includes(absent)), `${kind} unexpected part ${absent}`);
      assert.ok(direct.model.properties && direct.model.properties.mass > 0, kind);
      assert.deepEqual(selected.model.properties, direct.model.properties, kind);
      assert.deepEqual(selected.model.dimensions, direct.model.dimensions, kind);
      assert.deepEqual(selected.model.affordances, direct.model.affordances, kind);
      assert.ok(direct.model.affordances, kind);
      const sites = direct.model.affordances.map(({ id }) => id);
      assert.ok(sites.length > 0, kind);
      const family = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(direct, { tables: ["pose"], sites }));
      const dispatch = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(selected, { tables: ["pose"], sites }));
      assert.deepEqual(dispatch.joints, family.joints, kind);
      const headJoint = family.joints.find((joint) => joint.id === "head" || joint.id.endsWith(":head"));
      assert.ok(headJoint, `${kind} head joint`);
      for (const angle of [-10, 0, 5]) {
        const state: Record<string, readonly number[]> = {
          [headJoint.id]: headJoint.axes.length === 1 ? [angle] : [angle, 0, 0],
        };
        const expectedPose = requireArchetypeFixture(family.read({ type: "pose", state }));
        const actual = requireArchetypeFixture(dispatch.read({ type: "pose", state }));
        assert.deepEqual(actual.affordances, expectedPose.affordances, `${kind} at ${angle}`);
      }
    });
});
