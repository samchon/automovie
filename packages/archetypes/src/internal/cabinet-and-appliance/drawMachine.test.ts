import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { MACHINE_INPUTS } from "../../executable/cases/internal/MACHINE_INPUTS";
import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeVendingMachine } from "../../models/architecture/interior/AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import { AutoMovieArchetypePayStation } from "../../models/architecture/structure/AutoMovieArchetypePayStation";

describe("machine family forms", (): void => {
  test("a pay station satisfies the shared model laws and reports nonpositive mass", (): void => {
    const built = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypePayStation.create(
        { mass: MACHINE_INPUTS.payStation.mass, id: "machine" },
        7,
      ),
    );
    assert.ok(built.success, JSON.stringify(built));
    assert.equal(built.value.model.id, "machine");
    assert.deepEqual(inspectArchetypeModel(archetypeFamilyCompiler, built.value), []);
    const faulty = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypePayStation.create({ mass: -1 }, 7),
    );
    assert.ok(
      requireDrawnFaults(faulty).some(({ segments }) => segments.includes("mass")),
    );
    const front = built.value.model.affordances.find(({ id }) => id === "front");
    assert.ok(front !== undefined);
    assert.ok(Math.abs(front.frame.translation.z) > 0);
  });

  test("a vending machine satisfies the shared model laws and reports nonpositive mass", (): void => {
    const built = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeVendingMachine.create(
        { mass: MACHINE_INPUTS.vendingMachine.mass, id: "vendor" },
        7,
      ),
    );
    assert.ok(built.success, JSON.stringify(built));
    assert.equal(built.value.model.id, "vendor");
    assert.deepEqual(inspectArchetypeModel(archetypeFamilyCompiler, built.value), []);
    const faulty = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeVendingMachine.create({ mass: -1 }, 7),
    );
    assert.ok(
      requireDrawnFaults(faulty).some(({ segments }) => segments.includes("mass")),
    );
  });

  test("an ATM reports nonpositive mass", (): void => {
    const faulty = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeAtm.create({ mass: -1 }, 1),
    );
    assert.ok(
      requireDrawnFaults(faulty).some(({ segments }) => segments.includes("mass")),
    );
  });
});
