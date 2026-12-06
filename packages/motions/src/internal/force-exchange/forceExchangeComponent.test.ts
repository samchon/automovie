import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { forceExchangeComponent } from "./forceExchangeComponent";

describe("forceExchangeComponent", () => {
  test("rebuilds the vector from its components 0, 1 and 2", () => {
    const v: IAutoMovieVector3 = { x: 1.5, y: -2, z: 0.25 };
    const [x, y, z] = [0, 1, 2].map((i: number) => forceExchangeComponent(v, i));
    assert.deepEqual({ x, y, z }, v);
  });
});
