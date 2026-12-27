import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { QUADRUPED_INPUTS } from "../../../executable/cases/internal/QUADRUPED_INPUTS";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeFoal } from "../equid/AutoMovieArchetypeFoal";
import { AutoMovieArchetypeHorse } from "../equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../equid/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "../wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../wildlife/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeCat } from "./AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "./AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "./AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "./AutoMovieArchetypeOx";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const OWN = {
  horse: (seed: number) => AutoMovieArchetypeHorse.create(QUADRUPED_INPUTS.horse, seed),
  pony: (seed: number) => AutoMovieArchetypePony.create(QUADRUPED_INPUTS.pony, seed),
  donkey: (seed: number) => AutoMovieArchetypeDonkey.create(QUADRUPED_INPUTS.donkey, seed),
  mule: (seed: number) => AutoMovieArchetypeMule.create(QUADRUPED_INPUTS.mule, seed),
  dog: (seed: number) => AutoMovieArchetypeDog.create(QUADRUPED_INPUTS.dog, seed),
  cat: (seed: number) => AutoMovieArchetypeCat.create({}, seed),
  ox: (seed: number) => AutoMovieArchetypeOx.create(QUADRUPED_INPUTS.ox, seed),
  camel: (seed: number) => AutoMovieArchetypeCamel.create(QUADRUPED_INPUTS.camel, seed),
  deer: (seed: number) => AutoMovieArchetypeDeer.create({}, seed),
};

// One animal of each head: with ears on it, by a place and by a length of the nose, of a tacked and an
// untacked producer.
for (const params of [QUADRUPED_INPUTS.horse, QUADRUPED_INPUTS.dog, QUADRUPED_INPUTS.cat, QUADRUPED_INPUTS.camel])
  test(`keeps the coat and joint travel under the detailed ${params.kind} head`, () => {
    const seed: number = 1;
    const low = AutoMovieArchetypeQuadruped.create({ ...params, detail: "low" }, seed);
    const high = AutoMovieArchetypeQuadruped.create({ ...params, detail: "high" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeQuadruped.create(params, seed));
    const base = prepareArchetype(low, { tables: [] });
    const states = [0, 0.5, 1].map((share) => Object.fromEntries(
      base.reader.joints.map(({ id, axes }) => [id, axes.map(({ range }) =>
        range === null ? 0 : (1 - share) * range[0] + share * range[1])]),
    ));
    assertArchetypeDetail(low, high, states);
    const detail = prepareArchetype(high);
    const coat = base.model.parts.find(({ id }) => id === "skin")!;
    assert.ok(coat.geometry.type === "mesh" && coat.geometry.mesh.skin);
    assert.deepEqual(detail.model.parts.find(({ id }) => id === "skin"), coat);
    const head = detail.model.parts.find(({ id }) => id === "head")!.geometry;
    const original = base.model.parts.find(({ id }) => id === "head")!.geometry;
    assert.ok(head.type === "mesh" && original.type === "primitive" && original.shape.type === "capsule");
    // Local +Y ends at the muzzle, beyond the nose joint by one radius.
    const axis = head.mesh.positions.filter((_, i) => i % 3 === 1);
    assert.ok(Math.abs(Math.max(...axis) - original.shape.height / 2 - original.shape.radius) < 1e-10);
    assert.ok(Math.abs(Math.max(...axis) + Math.min(...axis)) < 1e-10);
  });

test("the age table carries detail through to a foal with measured ear hinges", () => {
  const { age, body, saddleBehind } = AutoMovieArchetypeFoal.REFERENCE;
  const params = { age, body, saddleBehind };
  assertArchetypeDetail(
    AutoMovieArchetypeFoal.create({ ...params, detail: "low" }, 11),
    AutoMovieArchetypeFoal.create({ ...params, detail: "high" }, 11),
    [{ head: [-30, 0, 0] }, { head: [15, 0, 0] }],
  );
});

test("declares each kind as that kind's own family does from the same seed", (): void => {
  for (const kind of AutoMovieArchetypeQuadruped.KINDS) {
    const chosen = AutoMovieArchetypeQuadruped.create(QUADRUPED_INPUTS[kind], 7);
    assert.deepEqual(chosen, OWN[kind](7));
    assert.equal(chosen.draw.family, kind);
  }
});

test("reports an undocumented kind, offering the documented kinds", (): void => {
  const input = { ...QUADRUPED_INPUTS.dog };
  Reflect.set(input, "kind", "zebra");
  const result = compiler.model.compile(AutoMovieArchetypeQuadruped.create(input, 1));
  const faults = requireDrawnFaults(result);
  const issue = faults.find(({ segments }) => segments.includes("kind"));
  assert.equal(issue?.value, "zebra");
  assert.deepEqual(issue?.feasible, {
    kind: "alternatives", values: [...AutoMovieArchetypeQuadruped.KINDS].sort(),
  });
});
