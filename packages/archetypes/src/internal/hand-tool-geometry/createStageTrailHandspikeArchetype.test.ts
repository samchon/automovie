import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { FIELD_IMPLEMENTS_HANDSPIKE } from "./FIELD_IMPLEMENTS_HANDSPIKE";
import { createStageTrailHandspikeArchetype } from "./createStageTrailHandspikeArchetype";

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

test("builds the read trail handspike at its length and weight, every part finite", (): void => {
  const handspike = createStageTrailHandspikeArchetype({ id: "battery/handspike" }, 1);
  close(archetypeExtent(handspike, "y").high, FIELD_IMPLEMENTS_HANDSPIKE.length, "length");
  close(handspike.body.mass, FIELD_IMPLEMENTS_HANDSPIKE.mass, "mass");
  for (const [id, mass] of Object.entries(handspike.masses)) assert.ok(Number.isFinite(mass) && mass > 0, `${id} ${mass}`);
  assert.equal(handspike.id, "battery/handspike");
  assert.equal(handspike.name, "trailHandspike");
});
