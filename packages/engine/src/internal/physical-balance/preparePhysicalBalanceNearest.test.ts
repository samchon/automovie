import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalBalanceNearest } from "./preparePhysicalBalanceNearest";

describe("preparePhysicalBalanceNearest", () => {
  // Counter-clockwise in (x, z).
  const square: IAutoMovieVector3[] = [
    { x: -0.1, y: 0, z: -0.1 },
    { x: 0.1, y: 0, z: -0.1 },
    { x: 0.1, y: 0, z: 0.1 },
    { x: -0.1, y: 0, z: 0.1 },
  ];
  const nearest = preparePhysicalBalanceNearest(square);

  test("keeps a point inside the polygon", () => {
    const point = { x: 0.02, y: 0.7, z: -0.03 };
    const out = nearest(point);
    assert.deepEqual(out, point);
    assert.notEqual(out, point);
  });

  test("projects a point outside onto the nearest edge, at its own height", () => {
    const out = nearest({ x: 0.3, y: 0.7, z: 0.05 });
    assert.ok(Math.abs(out.x - 0.1) < 1e-12 && Math.abs(out.z - 0.05) < 1e-12);
    assert.equal(out.y, 0.7);
  });

  test("projects a point beyond a corner onto the corner", () => {
    const out = nearest({ x: 0.3, y: 0, z: 0.4 });
    assert.ok(Math.abs(out.x - 0.1) < 1e-12 && Math.abs(out.z - 0.1) < 1e-12);
  });

  test("takes a single point as the nearest for every point", () => {
    assert.deepEqual(
      preparePhysicalBalanceNearest([{ x: 1, y: 5, z: 2 }])({ x: 0, y: 0.5, z: 0 }),
      { x: 1, y: 0.5, z: 2 },
    );
  });

  test("projects onto a segment, which has no inside", () => {
    const segment = preparePhysicalBalanceNearest([
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    ]);
    assert.deepEqual(segment({ x: 0.5, y: 0, z: 0.5 }), { x: 0.5, y: 0, z: 0 });
  });
});
