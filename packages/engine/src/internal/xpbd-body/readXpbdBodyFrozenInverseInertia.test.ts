import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdBodyFrozenInverseInertia } from "./readXpbdBodyFrozenInverseInertia";

describe("readXpbdBodyFrozenInverseInertia", () => {
  const frozen = [2, 0, 0, 0, 3, 0, 1, 0, 4];

  test("applies a dynamic body's frozen inverse inertia", () => {
    const body = { dynamic: true, frozen } as unknown as AutoMovieEngineXpbdBody;
    assert.deepEqual(readXpbdBodyFrozenInverseInertia(body, { x: 1, y: 1, z: 1 }), { x: 2, y: 3, z: 5 });
  });

  test("gives a kinematic body no angular response", () => {
    const body = { dynamic: false, frozen } as unknown as AutoMovieEngineXpbdBody;
    assert.deepEqual(readXpbdBodyFrozenInverseInertia(body, { x: 1, y: 1, z: 1 }), { x: 0, y: 0, z: 0 });
  });
});
