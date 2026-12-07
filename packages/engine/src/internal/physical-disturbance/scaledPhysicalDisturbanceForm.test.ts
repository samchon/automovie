import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { scaledPhysicalDisturbanceForm } from "./scaledPhysicalDisturbanceForm";

describe("scaledPhysicalDisturbanceForm", () => {
  test("scales both floor components", () => {
    assert.deepEqual(scaledPhysicalDisturbanceForm({ x: 1.5, z: -2 }, 2), { x: 3, z: -4 });
  });
});
