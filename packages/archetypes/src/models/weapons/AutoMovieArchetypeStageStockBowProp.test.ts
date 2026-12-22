import type { IAutoMovieCompilerLocation, IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeStageStockBowProp } from "./AutoMovieArchetypeStageStockBowProp";

const location: IAutoMovieCompilerLocation = {
  file: "src/models/weapons/AutoMovieArchetypeStageStockBowProp.test.ts",
  line: 10,
  column: 18,
};

const IDENTITY: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("AutoMovieArchetypeStageStockBowProp", (): void => {
  test("couples string to crank for the cranequin and frees string for stirrup spanning", (): void => {
    const cranequin = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeStageStockBowProp.create({ location, triggerTravel: 0.01, spanning: "cranequin" }, 1),
      ),
    );
    const cranequinReader = requireArchetypeFixture(
      compiler.model.prepare(cranequin, { tables: ["site"], sites: ["nock"] }),
    );
    assert.ok(cranequin.model.affordances.some(({ id }) => id === "crank"));
    assert.equal(
      cranequinReader.read({ type: "site", id: "nock", placement: IDENTITY, state: { string: [0.05] } }).success,
      false,
    );
    assert.equal(
      cranequinReader.read({ type: "site", id: "nock", placement: IDENTITY, state: { crank: [360] } }).success,
      true,
    );

    const stirrup = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeStageStockBowProp.create(
          { location, triggerTravel: 0.01, spanning: "stirrup" },
          1,
        ),
      ),
    );
    const stirrupReader = requireArchetypeFixture(
      compiler.model.prepare(stirrup, { tables: ["site"], sites: ["nock"] }),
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
