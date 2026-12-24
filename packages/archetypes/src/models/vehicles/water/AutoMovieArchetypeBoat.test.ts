import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { WATERCRAFT_INPUTS } from "../../../executable/cases/internal/WATERCRAFT_INPUTS";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCanoe } from "./AutoMovieArchetypeCanoe";
import { AutoMovieArchetypePullingBoat } from "./AutoMovieArchetypePullingBoat";
import { AutoMovieArchetypeRowboat } from "./AutoMovieArchetypeRowboat";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const location = {
  file: "src/models/vehicles/water/AutoMovieArchetypeBoat.test.ts",
  line: 12,
  column: 18,
} as const;

describe("AutoMovieArchetypeBoat forms", (): void => {
  test("a rowboat selects the rowboat kind and satisfies the shared model laws", (): void => {
    const direct = compiler.model.compile(
      AutoMovieArchetypeBoat.create(
        {
          location,
          kind: "rowboat",
          id: "boat",
          measurements: WATERCRAFT_INPUTS.boatMeasurements,
        },
        7,
      ),
    );
    const wrapped = compiler.model.compile(
      AutoMovieArchetypeRowboat.create(
        {
          location,
          id: "boat",
          measurements: WATERCRAFT_INPUTS.boatMeasurements,
        },
        7,
      ),
    );
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.model.id, "boat");
    assert.deepEqual(wrapped.value.model.parts, direct.value.model.parts);
    assert.deepEqual(
      wrapped.value.model.dimensions,
      direct.value.model.dimensions,
    );
    assert.deepEqual(inspectArchetypeModel(compiler, wrapped.value), []);
    const faulty = compiler.model.compile(
      AutoMovieArchetypeRowboat.create({
        location,
        model: "whitehall17",
        draft: -1,
      }),
    );
    requireDrawnFaults(faulty);
  });

  test("a canoe selects the canoe kind and reports a nonpositive reach", (): void => {
    const direct = compiler.model.compile(
      AutoMovieArchetypeBoat.create({ location, kind: "canoe", id: "canoe" }, 7),
    );
    const wrapped = compiler.model.compile(
      AutoMovieArchetypeCanoe.create({ location, id: "canoe" }, 7),
    );
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.model.id, "canoe");
    assert.deepEqual(wrapped.value.model.parts, direct.value.model.parts);
    assert.deepEqual(
      wrapped.value.model.dimensions,
      direct.value.model.dimensions,
    );
    assert.deepEqual(inspectArchetypeModel(compiler, wrapped.value), []);
    const faulty = compiler.model.compile(
      AutoMovieArchetypeCanoe.create({ location, seatHeight: -1 }),
    );
    requireDrawnFaults(faulty);
  });

  test("a pulling boat selects the launch kind and reports a nonpositive length", (): void => {
    const direct = compiler.model.compile(
      AutoMovieArchetypeBoat.create(
        { location, kind: "launch", id: "launch" },
        7,
      ),
    );
    const wrapped = compiler.model.compile(
      AutoMovieArchetypePullingBoat.create({ location, id: "launch" }, 7),
    );
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.model.id, "launch");
    assert.deepEqual(wrapped.value.model.parts, direct.value.model.parts);
    assert.deepEqual(
      wrapped.value.model.dimensions,
      direct.value.model.dimensions,
    );
    assert.deepEqual(inspectArchetypeModel(compiler, wrapped.value), []);
    const faulty = compiler.model.compile(
      AutoMovieArchetypePullingBoat.create({ location, length: -1 }),
    );
    requireDrawnFaults(faulty);
  });
});
