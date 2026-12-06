import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createWashingMachineArchetype } from "./createWashingMachineArchetype";

// A millimetre, the tolerance of #3368 for a part following its articulation.
const MM: number = 1e-3;

test("opens the door the maker's 160 degrees, square to the front by its own width from its -X hinge", (): void => {
  const washer = createWashingMachineArchetype({}, 6);
  assert.equal(washer.affordance("door").travel, 160);
  const at = washer.affordance("door").frame.translation;
  const shut = archetypeExtent(washer, "x", ["door-ring"]);
  near(shut.low, at.x);
  near(archetypeExtent(washer.articulate({ door: 90 }), "z", ["door-ring"]).high, at.z + shut.size);
});

function near(got: number, wanted: number): void {
  assert.ok(nclose(got, wanted, MM), `${got}, ${wanted} expected`);
}
