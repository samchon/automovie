import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { scaledSinusoid } from "./scaledSinusoid";

describe("scaledSinusoid", () => {
  test("scales every coefficient", () => {
    assert.deepEqual(scaledSinusoid({ a: 3, b: 2, c: 1 }, -2), { a: -6, b: -4, c: -2 });
  });
});
