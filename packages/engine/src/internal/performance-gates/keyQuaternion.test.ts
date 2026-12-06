import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { keyQuaternion } from "./keyQuaternion";

describe("keyQuaternion", () => {
  test("reads the key at an index in glTF x, y, z, w order", () => {
    const track = {
      channel: { kind: "node" as const, node: "hips", path: "rotation" as const },
      times: [0, 1],
      values: [0, 0, 0, 1, 0.5, -0.5, 0.5, -0.5],
      interpolation: "linear" as const,
    };
    assert.deepEqual(keyQuaternion(track, 1), { x: 0.5, y: -0.5, z: 0.5, w: -0.5 });
    assert.deepEqual(keyQuaternion(track, 0), { x: 0, y: 0, z: 0, w: 1 });
  });
});
