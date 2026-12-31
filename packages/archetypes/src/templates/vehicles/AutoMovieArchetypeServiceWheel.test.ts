import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeServiceWheel } from "./AutoMovieArchetypeServiceWheel";

test("service wheel rests on its tread with a hub seat and opposed outward grips", () => {
  readPart(AutoMovieArchetypeServiceWheel.part(), (wheel) => {
    wheel.spans([0, 0, -0.32], [0.19, 0.64, 0.32]);
    wheel.stands("mount", [0, 0.32, 0], [1, 0, 0]);
    wheel.stands("leftGrip", [0.172, 0.32, 0.32], [0, 0, 1]);
    wheel.stands("rightGrip", [0.172, 0.32, -0.32], [0, 0, -1]);
    assert.deepEqual(wheel.sites(), ["leftGrip", "mount", "rightGrip"]);
    assert.ok(Math.abs(wheel.weigh().mass - 18) <= 1e-6);
  });
});
