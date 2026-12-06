import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { copyPhysicalTarget } from "./copyPhysicalTarget";

describe("copyPhysicalTarget", () => {
  it("owns the sample and pose containers while sharing the vectors", () => {
    const source = {
      pose: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      velocity: { x: 0, y: 0, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
    };
    const copy = copyPhysicalTarget(source);
    assert.notEqual(copy, source);
    assert.notEqual(copy.pose, source.pose);
    assert.equal(copy.pose.position, source.pose.position);
    assert.equal(copy.velocity, source.velocity);
    copy.pose.position = { x: 9, y: 9, z: 9 };
    assert.deepEqual(source.pose.position, { x: 1, y: 2, z: 3 });
  });
});
