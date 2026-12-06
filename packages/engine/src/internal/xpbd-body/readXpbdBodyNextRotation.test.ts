import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdBodyNextRotation } from "./readXpbdBodyNextRotation";

describe("readXpbdBodyNextRotation", () => {
  const current = { x: 0, y: 0, z: 0, w: 1 };
  const next = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

  test("copies a scheduled next rotation", () => {
    const body = { next: { rotation: next }, rotation: () => current } as unknown as AutoMovieEngineXpbdBody;
    const read = readXpbdBodyNextRotation(body);
    assert.deepEqual(read, next);
    assert.notEqual(read, next);
  });

  test("reads the current rotation with nothing scheduled", () => {
    const body = { next: undefined, rotation: () => current } as unknown as AutoMovieEngineXpbdBody;
    assert.equal(readXpbdBodyNextRotation(body), current);
  });
});
