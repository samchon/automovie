import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordanceJoint } from "@automovie/interface";

import { affordanceTravelRange } from "./affordanceTravelRange";

const base = {
  id: "a",
  frame: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  extent: null,
};
const range = (kind: IAutoMovieAffordanceJoint["kind"], travel?: number, reverse?: number) =>
  affordanceTravelRange({ ...base, kind, ...(travel === undefined ? {} : { travel }), ...(reverse === undefined ? {} : { reverse }) });

describe("affordanceTravelRange", (): void => {
  test("leaves an unlimited crank open and a wheel symmetric", (): void => {
    assert.deepEqual(range("crank"), { minimum: null, maximum: null });
    assert.deepEqual(range("wheel", 2), { minimum: -2, maximum: 2 });
  });

  test("a wheel that states its other way turns that far there, and not at all for 0", (): void => {
    assert.deepEqual(range("wheel", 60, 20), { minimum: -20, maximum: 60 });
    assert.deepEqual(range("wheel", 720, 0), { minimum: 0, maximum: 720 });
    assert.deepEqual(range("wheel", undefined, 15), { minimum: -15, maximum: 0 });
    assert.deepEqual(range("wheel"), { minimum: 0, maximum: 0 });
  });

  test("any joint goes back as far as it states, and no further where it states nothing", (): void => {
    assert.deepEqual(range("hinge", 1.5, 0.5), { minimum: -0.5, maximum: 1.5 });
    assert.deepEqual(range("button", 0.01, 0.002), { minimum: -0.002, maximum: 0.01 });
    assert.deepEqual(range("crank", 4, 1), { minimum: -1, maximum: 4 });
    assert.deepEqual(range("crank", 4), { minimum: 0, maximum: 4 });
    assert.deepEqual(range("slider"), { minimum: 0, maximum: 0 });
  });
});
