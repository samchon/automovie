import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareDrop } from "./prepareDrop";

describe("prepareDrop", (): void => {
  // A 0.5 m leg: a 3-4-5 triangle puts a planted ankle 0.3 m across at 0.4 m below the hip.
  const drop = prepareDrop(0.5);
  const hip: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  test("lowers the hip until a leg reaching across reaches its ankle", (): void => {
    // The ankle lies 0.9 m below the hip: the hip lowers 0.5 m.
    assert.ok(Math.abs(drop(hip, { x: 0.3, y: 0.1, z: 0 }, 0) - 0.5) < 1e-12);
    assert.ok(Math.abs(drop(hip, { x: 0, y: 0.1, z: -0.3 }, 0) - 0.5) < 1e-12);
  });

  test("keeps the drop already asked when it lowers the hip further", (): void => {
    assert.equal(drop(hip, { x: 0.3, y: 0.1, z: 0 }, 0.6), 0.6);
  });

  test("asks no drop of a leg without a goal or one beyond its reach across", (): void => {
    assert.equal(drop(hip, undefined, 0.2), 0.2);
    assert.equal(drop(hip, { x: 0.5, y: 0, z: 0 }, 0.2), 0.2);
  });
});
