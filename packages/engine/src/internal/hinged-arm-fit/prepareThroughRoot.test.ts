import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { prepareThroughRoot } from "./prepareThroughRoot";

const about = (x: number, y: number, z: number, degrees: number) => {
  const h = (degrees * Math.PI) / 360;
  return { x: x * Math.sin(h), y: y * Math.sin(h), z: z * Math.sin(h), w: Math.cos(h) };
};

describe("prepareThroughRoot", () => {
  test("leaves out upper^-1 into for coaxial turns", () => {
    // About one axis, out upper^-1 into turns by out - upper + into degrees.
    const read = prepareThroughRoot(about(0, 0, 1, 30), about(0, 0, 1, 50));
    assert.ok(qclose(read(about(0, 0, 1, 20)), about(0, 0, 1, 60), 1e-15));
  });

  test("returns out into for an unturned root", () => {
    const out = about(1, 0, 0, 90);
    const into = about(0, 1, 0, 90);
    // (x 90)(y 90) = 1/2 (1 + i + j + k)
    assert.ok(qclose(prepareThroughRoot(out, into)({ x: 0, y: 0, z: 0, w: 1 }), { x: 0.5, y: 0.5, z: 0.5, w: 0.5 }, 1e-15));
  });
});
