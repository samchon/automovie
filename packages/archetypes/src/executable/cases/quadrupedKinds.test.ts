import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCat } from "../../models/animals/domestic/AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "../../models/animals/domestic/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "../../models/animals/domestic/AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { AutoMovieArchetypeHorse } from "../../models/animals/equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../../models/animals/equid/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeQuadruped } from "../../models/animals/domestic/AutoMovieArchetypeQuadruped";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { QUADRUPED_INPUTS } from "./internal/QUADRUPED_INPUTS";

const families = {
  cat: () => AutoMovieArchetypeCat.create({}, 3),
  dog: () => AutoMovieArchetypeDog.create(QUADRUPED_INPUTS.dog, 3),
  donkey: () => AutoMovieArchetypeDonkey.create(QUADRUPED_INPUTS.donkey, 3),
  mule: () => AutoMovieArchetypeMule.create(QUADRUPED_INPUTS.mule, 3),
  ox: () => AutoMovieArchetypeOx.create(QUADRUPED_INPUTS.ox, 3),
  horse: () => AutoMovieArchetypeHorse.create(QUADRUPED_INPUTS.horse, 3),
  pony: () => AutoMovieArchetypePony.create(QUADRUPED_INPUTS.pony, 3),
  camel: () => AutoMovieArchetypeCamel.create(QUADRUPED_INPUTS.camel, 3),
  deer: () => AutoMovieArchetypeDeer.create({}, 3),
};

describe("a four-legged animal of any kind", (): void => {
  for (const kind of AutoMovieArchetypeQuadruped.KINDS)
    test(`builds a ${kind} of its own kind`, (): void => {
      const result = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeQuadruped.create(QUADRUPED_INPUTS[kind], 3));
      assert.ok(
        result.success,
        result.success
          ? ""
          : result.errors.map(({ reason }) => reason).join("\n"),
      );
      assert.equal(result.value.model.archetype, kind);
      const direct = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(families[kind]()));
      const selected = result.value;
      assert.ok(direct.model.properties && direct.model.properties.mass > 0, kind);
      assert.deepEqual(selected.model.properties, direct.model.properties, kind);
      assert.deepEqual(selected.model.dimensions, direct.model.dimensions, kind);
      assert.deepEqual(selected.model.affordances, direct.model.affordances, kind);
      const sites = direct.model.affordances.map(({ id }) => id);
      assert.ok(sites.length > 0, kind);
      const family = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(direct, { tables: ["pose"], sites }));
      const dispatch = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(selected, { tables: ["pose"], sites }));
      assert.deepEqual(dispatch.joints, family.joints, kind);
      for (const angle of [-10, 0, 5]) {
        const state = { head: [angle, 0, 0] };
        const expected = requireArchetypeFixture(family.read({ type: "pose", state }));
        const actual = requireArchetypeFixture(dispatch.read({ type: "pose", state }));
        assert.deepEqual(actual.affordances, expected.affordances, kind + " at " + angle);
      }
    });
});
