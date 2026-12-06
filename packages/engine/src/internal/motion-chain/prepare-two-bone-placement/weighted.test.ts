import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { qclose } from "../../../../../../tooling/test-runner/src/support/numeric/qclose";
import { weighted } from "./weighted";

const about = (degrees: number) => ({
  x: 0,
  y: 0,
  z: Math.sin((degrees * Math.PI) / 360),
  w: Math.cos((degrees * Math.PI) / 360),
});

describe("weighted", () => {
  test("returns the rotation itself at full weight", () => {
    const q = about(80);
    assert.equal(weighted(q, 1), q);
  });

  test("nlerps from identity along the shorter arc", () => {
    // nlerp(1, q, 1/2) bisects the chord: the half angle of a coaxial turn.
    assert.ok(qclose(weighted(about(90), 0.5), about(45), 1e-15));
    // A negative-w copy of the same turn weighs the same.
    const q = about(90);
    const flipped = { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
    assert.ok(qclose(weighted(flipped, 0.5), about(45), 1e-15));
  });

  test("returns identity at zero weight", () => {
    assert.deepEqual(weighted(about(120), 0), { x: 0, y: 0, z: 0, w: 1 });
  });
});
