import assert from "node:assert/strict";
import { test } from "vitest";

import { findHumanConjunctiva } from "./findHumanConjunctiva";

test("edge triangles face their eye independently of which corner starts the winding", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const eye = 1 / 32;
  const skin = {
    coordinates: new Float64Array([0, 0, 0, 1, 0, 0, 1, 0, 0]),
    owners: ["eye.pocket", "head"],
    restBones: [{
      bone: "rightEye", worldPosition: { x: 0, y: 0, z: eye },
      worldRotation: identity, localRotation: identity,
    }],
  };
  const step = 1 / 256;
  for (const z of [eye, -eye]) {
    for (const [rise, expected] of [[0, 1], [1, 1], [2, 0], [3, 0]] as const) {
      // The centroid is at (-3, rise + 1, 0) steps from the eye on this side.
      // At rise 2 this makes exactly 45 degrees, excluded by the strict test.
      const positions = [
        -3 * step, rise * step, z - step,
        -3 * step, (rise + 4) * step, z,
        -3 * step, (rise - 1) * step, z + step,
      ];
      for (const corners of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) {
        assert.equal(findHumanConjunctiva(skin, positions, corners)[0], z === eye ? expected : 0);
        assert.equal(findHumanConjunctiva(skin, positions, corners.reverse())[0], 0);
      }
    }
  }
});
