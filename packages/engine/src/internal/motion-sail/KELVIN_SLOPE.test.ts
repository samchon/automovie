import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { KELVIN_SLOPE } from "./KELVIN_SLOPE";

describe("KELVIN_SLOPE", () => {
  test("is the tangent of the Kelvin wake half-angle, asin(1/3)", () => {
    assert.ok(nclose(KELVIN_SLOPE, Math.tan(Math.asin(1 / 3)), 1e-15));
  });
});
