import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSamplePhysicalTarget } from "@automovie/interface";

import { posesPhysicalSpanPoseOf } from "./posesPhysicalSpanPoseOf";

describe("posesPhysicalSpanPoseOf", () => {
  test("keeps each bone goal's pose", () => {
    const arm = { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const leg = { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const goals = {
      arm: { pose: arm, other: 1 },
      leg: { pose: leg },
    } as unknown as Record<string, IAutoMovieSamplePhysicalTarget.IResult>;
    assert.deepEqual(posesPhysicalSpanPoseOf(goals), { arm, leg });
  });
});
