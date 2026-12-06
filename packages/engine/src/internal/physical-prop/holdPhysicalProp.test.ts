import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { holdPhysicalProp } from "./holdPhysicalProp";

describe("holdPhysicalProp", () => {
  test("samples a prop held still at its pose with no motion", () => {
    const position = { x: 1, y: 0, z: 2 };
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    const sample = holdPhysicalProp(position, rotation);
    assert.deepEqual(sample, {
      transform: { position, rotation },
      velocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
    });
    assert.notEqual(sample.transform.position, position);
    assert.notEqual(sample.transform.rotation, rotation);
  });

  test("gives each sample its own rates", () => {
    const position = { x: 0, y: 0, z: 0 };
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    const first = holdPhysicalProp(position, rotation);
    first.velocity.x = 5;
    assert.equal(holdPhysicalProp(position, rotation).velocity.x, 0);
  });
});
