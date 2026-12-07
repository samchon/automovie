import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { encloseOutwardInterval } from "./encloseOutwardInterval";

describe("encloseOutwardInterval", () => {
  test("returns ordered ends", () => {
    assert.deepEqual(encloseOutwardInterval(-1, 2), [-1, 2]);
    assert.deepEqual(encloseOutwardInterval(3, 3), [3, 3]);
  });

  test("refuses reversed ends", () => {
    assert.throws(() => encloseOutwardInterval(2, 1), /^Error: ordered enclosure is not representable$/);
  });
});
