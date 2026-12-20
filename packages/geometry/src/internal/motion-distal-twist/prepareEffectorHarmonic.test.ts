import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareEffectorHarmonic } from "./prepareEffectorHarmonic";

type IHarmonic = AutoMovieGeometryKinematicsOperations.IHarmonic;
const prepareHarmonic = AutoMovieGeometryKinematicsOperations.prepareHarmonic;

describe("prepareEffectorHarmonic", (): void => {
  test("reuses the rest-prepared harmonic once and rotates the local axis only when a placed base is supplied", (): void => {
    let calls = 0;
    const forAxis = (n: IAutoMovieVector3): IHarmonic => {
      calls += 1;
      return prepareHarmonic(n, { x: 0, y: 0, z: 1 });
    };

    const quarterZ = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const read = prepareEffectorHarmonic(forAxis, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    assert.equal(calls, 1);

    // Calling without placed base reuses the cached rest harmonic with zero extra forAxis calls.
    const first = read();
    const second = read();
    assert.equal(first, second);
    assert.equal(calls, 1);

    // Supplying quarterZ rotates local (1,0,0) -> (0,1,0), matching the rest harmonic values!
    const placed = read(quarterZ);
    assert.equal(calls, 2);
    const probe = { x: 0.6, y: 0.8, z: 0 };
    const expected = first(probe);
    const actual = placed(probe);
    for (let i = 0; i < 3; ++i) {
      assert.ok(Math.abs(actual[i]! - expected[i]!) <= 1e-15);
    }
  });
});
