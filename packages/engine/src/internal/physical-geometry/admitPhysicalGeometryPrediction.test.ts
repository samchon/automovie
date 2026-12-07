import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { admitPhysicalGeometryPrediction } from "./admitPhysicalGeometryPrediction";

describe("admitPhysicalGeometryPrediction", () => {
  test("admits zero and positive predictions", () => {
    admitPhysicalGeometryPrediction(0);
    admitPhysicalGeometryPrediction(0.25);
    admitPhysicalGeometryPrediction(Infinity);
  });

  test("refuses a negative prediction", () => {
    assert.throws(
      () => admitPhysicalGeometryPrediction(-Number.MIN_VALUE),
      /Invalid physical contact query time or prediction/,
    );
  });
});
