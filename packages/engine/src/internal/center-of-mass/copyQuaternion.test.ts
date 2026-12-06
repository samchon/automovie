import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { copyQuaternion } from "./copyQuaternion";

describe("copyQuaternion", (): void => {
  test("returns a fresh record that a later change to the source leaves alone", (): void => {
    const source: { x: number; y: number; z: number; w: number } = { x: 0.5, y: -0.5, z: 0.5, w: -0.5 };
    const copy: IAutoMovieQuaternion = copyQuaternion(source);
    assert.notEqual(copy, source);
    source.x = 9;
    assert.deepEqual(copy, { x: 0.5, y: -0.5, z: 0.5, w: -0.5 });
  });
});
