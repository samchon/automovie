
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { sinusoidAt } from "./sinusoidAt";

describe("sinusoidAt", () => {
  test("reads the constant, cosine and sine terms", () => {
    assert.equal(sinusoidAt([1, 2, 3], 0), 3);
    assert.ok(nclose(sinusoidAt([1, 2, 3], Math.PI / 2), 4, 1e-15));
    assert.ok(nclose(sinusoidAt([1, 2, 3], Math.PI), -1, 1e-15));
  });
});
