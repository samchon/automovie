import assert from "node:assert/strict";
import { describe, test } from "vitest";


import { local } from "./local";
import { StepPlantsFixture } from "../../test/motions/StepPlantsFixture";

const { TREAD, near } = StepPlantsFixture;

describe("local", () => {
  test("expresses a world point in a surface's frame", () => {
    assert.ok(near(local(TREAD, { x: 1.5, y: 0.25, z: 0.3 }), { x: -0.3, y: 0.05, z: 0 }));
  });
});
