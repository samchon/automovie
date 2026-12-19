import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IAutoMovieModel } from "@automovie/interface";

import { hashEnvironmentValue } from "./hashEnvironmentValue";
import { sameEnvironmentValue } from "./sameEnvironmentValue";

describe("sameEnvironmentValue", (): void => {
  it("compares records by the keys that hold a value, in any order", (): void => {
    const left = { a: 1, b: [2, { c: "d" }], e: undefined };
    const right = { b: [2, { c: "d" }], a: 1 };
    assert.ok(sameEnvironmentValue(left, right));
    assert.equal(hashEnvironmentValue(left), hashEnvironmentValue(right));
    assert.ok(!sameEnvironmentValue(left, { ...right, b: [2, { c: "e" }] }));
    assert.ok(!sameEnvironmentValue([1, 2], [1, 2, 3]));
    assert.ok(!sameEnvironmentValue({ a: 1 }, [1]));
  });

  it("tells -0 from 0 and NaN from nothing else, as Object.is does", (): void => {
    assert.ok(!sameEnvironmentValue({ x: -0 }, { x: 0 }));
    assert.notEqual(
      hashEnvironmentValue({ x: -0 }),
      hashEnvironmentValue({ x: 0 }),
    );
    assert.ok(sameEnvironmentValue({ x: Number.NaN }, { x: Number.NaN }));
    assert.equal(
      hashEnvironmentValue({ x: Number.NaN }),
      hashEnvironmentValue({ x: Number.NaN }),
    );
  });

  it("compares a supplied model and anything that is no plain record by identity", (): void => {
    const model = (): IAutoMovieModel => ({
      id: "cup",
      name: "cup",
      origin: "generated",
      parts: [],
      skeleton: null,
      body: null,
      materials: [],
      asset: null,
    });
    const one: IAutoMovieModel = model();
    const supplied = (value: IAutoMovieModel) => ({ type: "compiled", model: value });
    assert.ok(sameEnvironmentValue(supplied(one), supplied(one)));
    assert.ok(!sameEnvironmentValue(supplied(one), supplied(model())));
    assert.equal(
      hashEnvironmentValue(supplied(one)),
      hashEnvironmentValue(supplied(model())),
    );
    const map: Map<string, number> = new Map([["a", 1]]);
    assert.ok(sameEnvironmentValue({ map }, { map }));
    assert.ok(!sameEnvironmentValue({ map }, { map: new Map([["a", 1]]) }));
  });
});
