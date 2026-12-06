import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSweptCapsuleCollision } from "@automovie/interface";

import { sample } from "./sample";

const span = (dx: number): IAutoMovieSweptCapsuleCollision.ISpan => ({
  a0: { x: dx, y: 0, z: 0 },
  b0: { x: dx, y: 1, z: 0 },
  a1: { x: dx + 2, y: 0, z: 0 },
  b1: { x: dx + 2, y: 1, z: 0 },
  radius: 0.1,
  basis: "displayed",
});

describe("sample", (): void => {
  test("samples both axis endpoints of both capsules at the fraction", (): void => {
    const s = sample(span(0), span(10), 0.5);
    assert.equal(s.at, 0.5);
    assert.deepEqual(s.first[0].value, { x: 1, y: 0, z: 0 });
    assert.deepEqual(s.first[1].value, { x: 1, y: 1, z: 0 });
    assert.deepEqual(s.second[0].value, { x: 11, y: 0, z: 0 });
    assert.deepEqual(s.second[1].value, { x: 11, y: 1, z: 0 });
  });
});
