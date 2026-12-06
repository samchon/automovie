import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { applyXpbdVelocityPair } from "./applyXpbdVelocityPair";

describe("applyXpbdVelocityPair", () => {
  const body = (inverseMass: number) => ({
    dynamic: true,
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
    inverseMass: () => inverseMass,
    frozenInverseInertia: (v: IAutoMovieVector3): IAutoMovieVector3 => v,
  });

  test("pushes the first body along the impulse and the second against it", () => {
    const first = body(0.5);
    const second = body(0.25);
    applyXpbdVelocityPair(
      first as unknown as AutoMovieEngineXpbdBody,
      second as unknown as AutoMovieEngineXpbdBody,
      { x: 0, y: 4, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    );
    assert.deepEqual(first.velocity, { x: 0, y: 2, z: 0 });
    assert.deepEqual(second.velocity, { x: 0, y: -1, z: 0 });
    // (1, 0, 0) x (0, 4, 0) = (0, 0, 4)
    assert.equal(first.angularVelocity.z, 4);
    assert.equal(second.angularVelocity.z, -4);
  });

  test("pushes only the first body against the world", () => {
    const first = body(1);
    applyXpbdVelocityPair(first as unknown as AutoMovieEngineXpbdBody, null, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
    assert.deepEqual(first.velocity, { x: 1, y: 0, z: 0 });
  });
});
