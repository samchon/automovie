import type { ISolidSplitMeshWriter } from "./ISolidSplitMeshWriter";
import type { ISolidSplitVertex } from "./ISolidSplitVertex";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { MOTION_KEY_ZERO } from "../exact-polynomials/motionKeyFraction";
import { solidSplitWritePolygon } from "./solidSplitWritePolygon";

function points(count: number): ISolidSplitVertex[] {
  return Array.from({ length: count }, (_: unknown, k: number): ISolidSplitVertex => ({ point: { x: k, y: 0, z: 0 }, normal: null, uv: null, distance: MOTION_KEY_ZERO }));
}

describe("solidSplitWritePolygon", () => {
  test("writes a triangle once and a quadrilateral as a fan from its first corner", () => {
    for (const [count, expected] of [[3, [[0, 1, 2]]], [4, [[0, 1, 2], [0, 2, 3]]]] as const) {
      const written: number[][] = [];
      const writer = { mesh: null as never, triangle: (a: ISolidSplitVertex, b: ISolidSplitVertex, c: ISolidSplitVertex): void => void written.push([a.point.x, b.point.x, c.point.x]) } as ISolidSplitMeshWriter;
      solidSplitWritePolygon(writer, points(count));
      assert.deepEqual(written, expected);
    }
  });
});
