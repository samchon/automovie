import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atan2Binary64 } from "../../binary64/binary64Operations/atan2Binary64";
import { elevation } from "./elevation";

describe("elevation", (): void => {
  test("computes elevation accurately at Number.MAX_VALUE without overflow", (): void => {
    const got: number = elevation({
      x: Number.MAX_VALUE,
      y: Number.MAX_VALUE,
      z: Number.MAX_VALUE,
    });
    const expected: number = (atan2Binary64(1, Math.SQRT2) * 180) / Math.PI;
    assert.ok(Math.abs(got - expected) <= 1e-12, `got ${got}, expected ${expected}`);
    assert.equal(elevation({ x: 0, y: 0, z: 0 }), 0);
  });
});
