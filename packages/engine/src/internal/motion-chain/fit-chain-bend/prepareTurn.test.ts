import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareTurn } from "./prepareTurn";

describe("prepareTurn", () => {
  test("reads the squared radians to the reference from an unnormalized rotation", () => {
    const turn = prepareTurn({ x: 0, y: 0, z: 0, w: 1 });
    const h = Math.sin(Math.PI / 8);
    // 2 x (45 degrees about y), scaled.
    const q = { x: 0, y: 2 * h, z: 0, w: 2 * Math.cos(Math.PI / 8) };
    assert.ok(nclose(turn(q), (Math.PI / 4) ** 2, 1e-14));
  });

  test("reads zero at the reference", () => {
    const reference = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    assert.ok(nclose(prepareTurn(reference)(reference), 0, 1e-14));
  });
});
