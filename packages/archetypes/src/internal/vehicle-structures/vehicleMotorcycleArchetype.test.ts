import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeMotorcycle } from "../../vehicles/land/AutoMovieArchetypeMotorcycle";
import { vehicleMotorcycleArchetype } from "./vehicleMotorcycleArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("vehicleMotorcycleArchetype", (): void => {
  const machine = requireArchetypeFixture(AutoMovieArchetypeMotorcycle.create({ kind: "motorcycle" }));
  const sheet = vehicleMotorcycleArchetype(machine);

  test("centres its root between the axles of the drawn wheelbase", (): void => {
    assert.equal(sheet.type, "two-wheel");
    assert.equal(sheet.wheelbase, machine.dimensions.wheelbase);
    assert.equal(sheet.rear, machine.dimensions.wheelbase! / 2);
    assert.equal(sheet.lean, AutoMovieArchetypeMotorcycle.LEAN);
  });
});
