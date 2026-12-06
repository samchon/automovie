import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { perpendicular } from "./perpendicular";

describe("perpendicular", () => {
  it("returns a unit vector orthogonal to each unit input", () => {
    const s = Math.sqrt(1 / 3);
    for (const n of [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: s, y: s, z: s },
      { x: 0.6, y: 0, z: -0.8 },
    ] satisfies IAutoMovieVector3[]) {
      const p = perpendicular(n);
      assert.ok(Math.abs(p.x * n.x + p.y * n.y + p.z * n.z) <= 1e-14);
      assert.ok(Math.abs(Math.hypot(p.x, p.y, p.z) - 1) <= 1e-14);
    }
  });
});
