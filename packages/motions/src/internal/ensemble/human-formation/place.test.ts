import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { place } from "./place";

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.y - b.y) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;
}

describe("place (formation)", () => {
  test("puts lateral to the frame's right and depth to its rear", () => {
    const at: IAutoMovieVector3 = { x: 1, y: 0.5, z: 2 };
    // Facing +Z, the right is -X and the rear is -Z.
    assert.ok(near(place({ at, heading: 0 }, { lateral: 1, depth: 0 }), { x: 0, y: 0.5, z: 2 }));
    assert.ok(near(place({ at, heading: 0 }, { lateral: 0, depth: 1 }), { x: 1, y: 0.5, z: 1 }));
    // Facing +X, the right is +Z and the rear is -X.
    assert.ok(near(place({ at, heading: 90 }, { lateral: 1, depth: 0 }), { x: 1, y: 0.5, z: 3 }));
    assert.ok(near(place({ at, heading: 90 }, { lateral: 0, depth: 1 }), { x: 0, y: 0.5, z: 2 }));
  });

  test("keeps the distance from the origin whatever the heading", () => {
    for (const heading of [0, 30, 135, -60]) {
      const p: IAutoMovieVector3 = place({ at: { x: 0, y: 0, z: 0 }, heading }, { lateral: 3, depth: 4 });
      assert.ok(Math.abs(Math.hypot(p.x, p.z) - 5) < 1e-12, String(heading));
    }
  });
});
