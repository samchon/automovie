import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { affordanceTravelRange } from "./affordanceTravelRange";

const base = {
  id: "a",
  frame: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  extent: null,
};
const range = (kind: IAutoMovieAffordance["kind"], travel?: number, reverse?: number) =>
  affordanceTravelRange({ ...base, kind, ...(travel === undefined ? {} : { travel }), ...(reverse === undefined ? {} : { reverse }) });

describe("affordanceTravelRange", (): void => {
  test("leaves an unlimited crank open and a wheel symmetric", (): void => {
    assert.deepEqual(range("crank"), { minimum: null, maximum: null });
    assert.deepEqual(range("wheel", 2), { minimum: -2, maximum: 2 });
  });

  test("admits reverse travel only for reversible kinds", (): void => {
    assert.deepEqual(range("hinge", 1.5, 0.5), { minimum: -0.5, maximum: 1.5 });
    assert.deepEqual(range("button", 0.01, 0.5), { minimum: 0, maximum: 0.01 });
    assert.deepEqual(range("crank", 4), { minimum: 0, maximum: 4 });
    assert.deepEqual(range("slider"), { minimum: 0, maximum: 0 });
  });
});
