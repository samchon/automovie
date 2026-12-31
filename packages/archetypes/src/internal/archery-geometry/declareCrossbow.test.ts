import type { IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";

const IDENTITY: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("a crossbow", (): void => {
  test("couples string to crank for the cranequin and frees string for stirrup spanning", (): void => {
    const cranequin = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypeBow.create({ kind: "crossbow", triggerTravel: 0.01, spanning: "cranequin" }, 1),
      ),
    );
    const cranequinReader = requireArchetypeFixture(
      archetypeFamilyCompiler.model.prepare(cranequin, { tables: ["site"], sites: ["nock"] }),
    );
    assert.ok(cranequin.model.affordances.some(({ id }) => id === "crank"));
    assert.equal(
      cranequinReader.read({
        type: "site",
        id: "nock",
        placement: IDENTITY,
        state: { crank: [360], string: [0] },
      }).success,
      false,
    );
    assert.equal(
      cranequinReader.read({ type: "site", id: "nock", placement: IDENTITY, state: { crank: [360] } }).success,
      true,
    );

    const stirrup = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypeBow.create(
          { kind: "crossbow", triggerTravel: 0.01, spanning: "stirrup" },
          1,
        ),
      ),
    );
    const stirrupReader = requireArchetypeFixture(
      archetypeFamilyCompiler.model.prepare(stirrup, { tables: ["site"], sites: ["nock"] }),
    );
    assert.equal(stirrup.model.affordances.some(({ id }) => id === "crank"), false);
    const rest = requireArchetypeFixture(
      stirrupReader.read({ type: "site", id: "nock", placement: IDENTITY, state: {} }),
    );
    const drawn = requireArchetypeFixture(
      stirrupReader.read({ type: "site", id: "nock", placement: IDENTITY, state: { string: [0.05] } }),
    );
    assert.ok(Math.abs(rest.frame.translation.z - drawn.frame.translation.z - 0.05) <= 1e-6);
  });
});
