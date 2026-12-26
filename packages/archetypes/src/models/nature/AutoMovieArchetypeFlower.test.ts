import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeFlower } from "./AutoMovieArchetypeFlower";

describe("AutoMovieArchetypeFlower", (): void => {
  test("bows the stem along its height through stemBend hinges, carrying rays and disc while leaves stay on the ground", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeFlower.create({ mass: 0.02 }, 1)),
    );
    const bends = publication.model.affordances.filter(
      ({ id, kind }) => kind === "hinge" && id.startsWith("stemBend"),
    );
    assert.equal(bends.length, 3);
    assert.equal(bends[0]!.rides, "stem");
    assert.equal(bends[1]!.rides, bends[0]!.id);
    assert.equal(bends[2]!.rides, bends[1]!.id);

    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
    );
    const rest = requireArchetypeFixture(reader.read({ type: "pose", state: {} }));
    const bent = requireArchetypeFixture(
      reader.read({
        type: "pose",
        state: Object.fromEntries(bends.map(({ id, travel }) => [id, [travel! / 2]])),
      }),
    );

    for (const part of ["rays", "disc"]) {
      const before = rest.parts.find(({ id }) => id === part)!.transform!.translation;
      const after = bent.parts.find(({ id }) => id === part)!.transform!.translation;
      assert.ok(after.z > before.z + 1e-3, `${part} leans toward +Z`);
      assert.ok(after.y < before.y - 1e-4, `${part} lowers as the stem bows`);
    }
    const restLeaf = rest.parts.find(({ id }) => id === "leaf-0")!.transform!.translation;
    const bentLeaf = bent.parts.find(({ id }) => id === "leaf-0")!.transform!.translation;
    assert.deepEqual(bentLeaf, restLeaf);
  });
});

for (const seed of [1, 7])
  test(`Flower selects a detailed disc at seed ${seed} without changing physical parts`, () => {
    const params: AutoMovieArchetypeFlower.IParams = AutoMovieArchetypeFlower.REFERENCE;
    assertDetailSelection(
      (options) => AutoMovieArchetypeFlower.create({ ...params, ...options }, seed),
      "disc",
      [{ stem: [-90] }, { stem: [90], stemBend1: [30] }],
    );
  });
