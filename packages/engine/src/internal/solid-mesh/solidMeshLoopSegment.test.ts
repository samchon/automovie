import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshLoopSegment } from "./solidMeshLoopSegment";

/* The world distance from p to the segment 0 -> d, with the chart embedded by u = (1, 0) and v = (c, s). */
function embedded(px: number, py: number, dx: number, dy: number, c: number, s: number): number {
  const P: [number, number] = [px + c * py, s * py];
  const D: [number, number] = [dx + c * dy, s * dy];
  const dd: number = D[0] * D[0] + D[1] * D[1];
  const t: number = dd > 0 ? Math.min(1, Math.max(0, (P[0] * D[0] + P[1] * D[1]) / dd)) : 0;
  return Math.hypot(P[0] - t * D[0], P[1] - t * D[1]);
}

describe("solidMeshLoopSegment", () => {
  test("measures the Euclidean distance to the segment under the identity metric", () => {
    assert.equal(solidMeshLoopSegment(1, 1, 2, 0, 1, 0, 1), 1);
    assert.equal(solidMeshLoopSegment(3, 1, 2, 0, 1, 0, 1), Math.SQRT2);
    assert.equal(solidMeshLoopSegment(-1, 0, 2, 0, 4, 0, 1), 2);
    assert.equal(solidMeshLoopSegment(3, 4, 0, 0, 1, 0, 1), 5);
  });

  test("agrees with the world distance of a sheared embedding", () => {
    // u = (1, 0), v = (1/2, sqrt 3 / 2): E = 1, F = 1/2, G = 1.
    const c: number = 0.5;
    const s: number = Math.sqrt(3) / 2;
    for (const [px, py, dx, dy] of [
      [0.3, 1.2, 2, -0.5],
      [-1, 0.5, 1, 1],
      [2, 2, 0.5, 0.25],
    ] satisfies [number, number, number, number][])
      assert(Math.abs(solidMeshLoopSegment(px, py, dx, dy, 1, c, 1) - embedded(px, py, dx, dy, c, s)) < 1e-14);
  });
});
