import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { copyVector } from "./copyVector";

describe("copyVector", (): void => {
  test("returns a fresh record that a later change to the source leaves alone", (): void => {
    const source: { x: number; y: number; z: number } = { x: 1, y: -0, z: 3 };
    const copy: IAutoMovieVector3 = copyVector(source);
    assert.notEqual(copy, source);
    source.z = 9;
    assert.equal(copy.z, 3);
    assert.ok(Object.is(copy.y, -0));
  });
});
