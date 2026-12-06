import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { FIELD_IMPLEMENTS_WORM } from "./FIELD_IMPLEMENTS_WORM";
import { createStageWormArchetype } from "./createStageWormArchetype";

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

test("builds the read 6-pdr worm at its length, staff and weight", (): void => {
  const worm = createStageWormArchetype({ id: "battery/worm" }, 1);
  close(archetypeExtent(worm, "y").high, FIELD_IMPLEMENTS_WORM.length, "length");
  close(archetypeExtent(worm, "x", ["staff"]).size, FIELD_IMPLEMENTS_WORM.staff, "staff");
  close(worm.body.mass, FIELD_IMPLEMENTS_WORM.mass, "mass");
  assert.equal(worm.id, "battery/worm");
  assert.equal(worm.name, "worm");
});
