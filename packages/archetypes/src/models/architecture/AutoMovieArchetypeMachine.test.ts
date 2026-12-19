import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { AutoMovieArchetypeMachine } from "./interior/AutoMovieArchetypeMachine";
import { AutoMovieArchetypeVendingMachine } from "./interior/AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetypePayStation } from "./structure/AutoMovieArchetypePayStation";

describe("machine family forms", (): void => {
  test("a pay station selects its machine kind and satisfies the shared model laws", (): void => {
    const direct = AutoMovieArchetypeMachine.create(
      { kind: "payStation", id: "machine" },
      7,
    );
    const wrapped = AutoMovieArchetypePayStation.create({ id: "machine" }, 7);
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.id, "machine");
    assert.deepEqual(wrapped.value.parts, direct.value.parts);
    assert.deepEqual(wrapped.value.dimensions, direct.value.dimensions);
    assert.deepEqual(inspectArchetypeModel(wrapped.value), []);
    const refused = AutoMovieArchetypePayStation.create({ mass: -1 });
    assert.ok(!refused.success);
    const front = wrapped.value.affordance("front");
    assert.ok(Math.abs(front.frame.translation.z) > 0);
  });

  test("a vending machine selects its machine kind and satisfies the shared model laws", (): void => {
    const direct = AutoMovieArchetypeMachine.create(
      { kind: "vendingMachine", id: "vendor" },
      7,
    );
    const wrapped = AutoMovieArchetypeVendingMachine.create(
      { id: "vendor" },
      7,
    );
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.id, "vendor");
    assert.deepEqual(wrapped.value.parts, direct.value.parts);
    assert.deepEqual(wrapped.value.dimensions, direct.value.dimensions);
    assert.deepEqual(inspectArchetypeModel(wrapped.value), []);
    const refused = AutoMovieArchetypeVendingMachine.create({ mass: -1 });
    assert.ok(!refused.success);
  });
});
