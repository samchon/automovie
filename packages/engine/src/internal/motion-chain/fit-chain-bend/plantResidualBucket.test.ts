
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { plantResidualBucket } from "./plantResidualBucket";

describe("plantResidualBucket", () => {
  test("buckets residuals by the 1e-7 m pin accuracy", () => {
    assert.equal(plantResidualBucket(0), 0);
    assert.equal(plantResidualBucket(0.5e-7), 0);
    assert.equal(plantResidualBucket(2.5e-7), 2);
  });
});
