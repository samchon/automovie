import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { leastSinusoidSwivel } from "./leastSinusoidSwivel";

describe("leastSinusoidSwivel", () => {
  test("puts the trough of sin s at -90 degrees", () => {
    assert.equal(leastSinusoidSwivel({ a: 0, b: 0, c: 1 }), -90);
  });

  test("has no trough for a constant wave", () => {
    assert.equal(leastSinusoidSwivel({ a: 4, b: 0, c: 0 }), null);
  });
});
