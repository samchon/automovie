import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { MACHINE_INPUTS } from "../../executable/cases/internal/MACHINE_INPUTS";
import { AutoMovieArchetypeMachine } from "./interior/AutoMovieArchetypeMachine";
import { AutoMovieArchetypeVendingMachine } from "./interior/AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetypePayStation } from "./structure/AutoMovieArchetypePayStation";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const LOCATION = {
  file: "src/models/architecture/AutoMovieArchetypeMachine.test.ts",
  line: 11,
  column: 1,
} as const;

describe("machine family forms", (): void => {
  test("a pay station selects its machine kind and satisfies the shared model laws", (): void => {
    const direct = compiler.model.compile(
      AutoMovieArchetypeMachine.create(
        {
          location: LOCATION,
          ...MACHINE_INPUTS.payStation,
          id: "machine",
        },
        7,
      ),
    );
    const wrapped = compiler.model.compile(
      AutoMovieArchetypePayStation.create(
        {
          location: LOCATION,
          mass: MACHINE_INPUTS.payStation.mass,
          id: "machine",
        },
        7,
      ),
    );
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.model.id, "machine");
    assert.deepEqual(wrapped.value.model.parts, direct.value.model.parts);
    assert.deepEqual(
      wrapped.value.model.dimensions,
      direct.value.model.dimensions,
    );
    assert.deepEqual(inspectArchetypeModel(compiler, wrapped.value), []);
    const faulty = compiler.model.compile(
      AutoMovieArchetypePayStation.create({ location: LOCATION, mass: -1 }, 7),
    );
    requireDrawnFaults(faulty);
    const front = wrapped.value.model.affordances.find(
      ({ id }) => id === "front",
    );
    assert.ok(front !== undefined);
    assert.ok(Math.abs(front.frame.translation.z) > 0);
  });

  test("a vending machine selects its machine kind and satisfies the shared model laws", (): void => {
    const direct = compiler.model.compile(
      AutoMovieArchetypeMachine.create(
        {
          location: LOCATION,
          ...MACHINE_INPUTS.vendingMachine,
          id: "vendor",
        },
        7,
      ),
    );
    const wrapped = compiler.model.compile(
      AutoMovieArchetypeVendingMachine.create(
        {
          location: LOCATION,
          mass: MACHINE_INPUTS.vendingMachine.mass,
          id: "vendor",
        },
        7,
      ),
    );
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.model.id, "vendor");
    assert.deepEqual(wrapped.value.model.parts, direct.value.model.parts);
    assert.deepEqual(
      wrapped.value.model.dimensions,
      direct.value.model.dimensions,
    );
    assert.deepEqual(inspectArchetypeModel(compiler, wrapped.value), []);
    const faulty = compiler.model.compile(
      AutoMovieArchetypeVendingMachine.create(
        { location: LOCATION, mass: -1 },
        7,
      ),
    );
    requireDrawnFaults(faulty);
  });
});
