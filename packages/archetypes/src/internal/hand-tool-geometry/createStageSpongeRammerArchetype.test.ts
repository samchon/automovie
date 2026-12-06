import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { FIELD_IMPLEMENTS_SPONGE_RAMMER } from "./FIELD_IMPLEMENTS_SPONGE_RAMMER";
import { createStageSpongeRammerArchetype } from "./createStageSpongeRammerArchetype";

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

test("builds the read 6-pdr sponge and rammer at its length, staff and weight", (): void => {
  const rammer = createStageSpongeRammerArchetype({ id: "battery/rammer" }, 1);
  close(archetypeExtent(rammer, "y").high, FIELD_IMPLEMENTS_SPONGE_RAMMER.length, "length");
  close(archetypeExtent(rammer, "x", ["staff"]).size, FIELD_IMPLEMENTS_SPONGE_RAMMER.staff, "staff");
  close(rammer.body.mass, FIELD_IMPLEMENTS_SPONGE_RAMMER.mass, "mass");
  assert.equal(rammer.id, "battery/rammer");
  assert.equal(rammer.name, "spongeRammer");
});
