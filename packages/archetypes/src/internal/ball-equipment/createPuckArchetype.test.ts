import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createPuckArchetype } from "./createPuckArchetype";

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("createPuckArchetype", (): void => {
  test("builds the puck 76 mm across and 25 mm thick, flat on the ice", (): void => {
    const puck = createPuckArchetype({}, 1);
    near(archetypeExtent(puck, "x").size, 0.076, "diameter");
    near(archetypeExtent(puck, "y").size, 0.025, "thickness");
    near(archetypeExtent(puck, "y").low, 0, "on the ice");
    const mass: number = puck.body.mass;
    assert(mass >= 0.156 && mass <= 0.17, `mass ${mass}`);
  });

  test("strikes the rim at its +Z edge across the whole thickness", (): void => {
    const rim = createPuckArchetype({}, 2).affordance("rim");
    assert.deepEqual(rim.frame.translation, { x: 0, y: 0.0125, z: 0.038 });
    assert.equal(rim.width, 0.076);
    assert.equal(rim.depth, 0.025);
  });

  test("slides on the ice at a rolling resistance of 0.05", (): void => {
    assert.equal(createPuckArchetype({}, 3).body.contact?.rolling, 0.05);
  });
});
