import { nclose } from "@automovie/config";
import type { IAutoMovieProfilePoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelStrapRoute } from "./IModelStrapRoute";
import { routeModelStrap } from "./routeModelStrap";

const CORNERS: number = 720;

/** A fine polygon in the unit circle, off the origin. */
const round: readonly IAutoMovieProfilePoint[] = Array.from({ length: CORNERS }, (_, i) => ({
  x: 3 + Math.cos((2 * Math.PI * i) / CORNERS),
  y: 1 + Math.sin((2 * Math.PI * i) / CORNERS),
}));
const at = (x: number, y: number): IAutoMovieProfilePoint => ({ x: 3 + x, y: 1 + y });
const measure = ({ points }: IModelStrapRoute): number =>
  points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y), 0);

describe("routeModelStrap", () => {
  it("is two tangents and the arc between them, on either side", () => {
    // Each tangent from two radii away is sqrt(3) long and turns by 60 degrees.
    for (const y of [1, -1]) {
      const route = routeModelStrap(round, at(-2, 0), at(2, 0), { x: 0, y });
      assert.ok(nclose(measure(route), 2 * Math.sqrt(3) + Math.PI / 3, 1e-4));
      assert.ok(route.points.every((p) => (p.y - 1) * y >= -1e-12));
      assert.equal(route.last, route.points.length - 2);
    }
  });

  it("goes round by the far side when that is the side stated", () => {
    // Two ends straight above, with the girth passing below.
    const route = routeModelStrap(round, at(0.1, 1.5), at(-0.1, 1.5), { x: 0, y: -1 });
    const reach: number = Math.hypot(0.1, 1.5);
    const turn: number = 2 * Math.PI - 2 * Math.atan(0.1 / 1.5) - 2 * Math.acos(1 / reach);
    assert.ok(nclose(measure(route), 2 * Math.sqrt(reach ** 2 - 1) + turn, 1e-4));
    assert.ok(Math.min(...route.points.map(({ y }) => y)) < 1e-3);
  });

  it("girds the part between two neighbouring corners", () => {
    const route = routeModelStrap(round, round[179]!, round[181]!, { x: 0, y: -1 });
    assert.equal(route.points.length, CORNERS - 1);
    assert.equal(route.last, CORNERS - 2);
  });

  it("is straight where it clears the part on the side stated", () => {
    const route = routeModelStrap(round, at(-2, 1.5), at(2, 1.5), { x: 0, y: 1 });
    assert.equal(route.last, null);
    assert.ok(nclose(measure(route), 4, 1e-15));
    // The same ends go under it when the side is below.
    const under = routeModelStrap(round, at(-2, 1.5), at(2, 1.5), { x: 0, y: -1 });
    assert.ok(measure(under) > 4 && under.last !== null);
  });

  it("starts an end inside the part at the nearest point of the outline", () => {
    const square = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
    const { points, last } = routeModelStrap(square, at(-0.9, 0), at(3, 0.5), { x: 0, y: 1 });
    assert.deepEqual(points.map(({ x, y }) => [x - 3, y - 1]), [[-1, 0], [-1, 1], [1, 1], [3, 0.5]]);
    assert.equal(last, 2);
  });

  it("refuses a side square to the plane", () => {
    assert.throws(() => routeModelStrap(round, at(-2, 0), at(2, 0), { x: 0, y: 0 }), /square to its plane/);
  });
});
