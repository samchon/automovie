import { archetypeExtent } from "../../../../../test/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../test/src/support/unit";
import { createStageTrailHandspikeArchetype } from "./createStageTrailHandspikeArchetype";

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

test("builds the 53 in, 7.25 lb trail handspike with positive conserved part masses", (): void => {
  const handspike = createStageTrailHandspikeArchetype({ id: "battery/handspike" }, 1);
  // 53 in = 1.3462 m, 7.25 lb = 3.2885446825 kg.
  close(archetypeExtent(handspike, "y").high, 53 * 0.0254, "length");
  close(handspike.body.mass, 7.25 * 0.45359237, "mass");
  const partMasses: [string, number][] = Object.entries(handspike.masses);
  assert.ok(partMasses.length > 0);
  let totalMass: number = 0;
  for (const [id, mass] of partMasses) {
    assert.ok(mass > 0, `${id} mass must be positive: ${mass}`);
    totalMass += mass;
  }
  close(totalMass, handspike.body.mass, "mass conservation");
  assert.equal(handspike.id, "battery/handspike");
  assert.equal(handspike.name, "trailHandspike");
});
