import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IWalkingPortal } from "./IWalkingPortal";
import { funnelWalkingPortals } from "./funnelWalkingPortals";

function point(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}

function portal(x: number, low: number, high: number): IWalkingPortal {
  return { left: point(x, high), right: point(x, low) };
}

function goal(at: IAutoMovieVector3): IWalkingPortal {
  return { left: at, right: at };
}

describe("funnelWalkingPortals", () => {
  test("walks straight through portals that contain the line", () => {
    const end: IAutoMovieVector3 = point(6, 0);
    assert.deepEqual(
      funnelWalkingPortals(point(0, 0), [portal(2, -1, 1), portal(4, -1, 1), goal(end)]),
      [point(0, 0), end],
    );
  });

  test("turns at the low corner of a raised portal", () => {
    // The opening at x = 3 spans z 2..5, above the straight line z = 0.
    const end: IAutoMovieVector3 = point(6, 0);
    assert.deepEqual(
      funnelWalkingPortals(point(0, 0), [portal(3, 2, 5), goal(end)]),
      [point(0, 0), point(3, 2), end],
    );
  });

  test("turns at the high corner of a lowered portal", () => {
    const end: IAutoMovieVector3 = point(6, 0);
    assert.deepEqual(
      funnelWalkingPortals(point(0, 0), [portal(3, -5, -2), goal(end)]),
      [point(0, 0), point(3, -2), end],
    );
  });

  test("restarts the funnel at each forced corner of a zigzag", () => {
    const end: IAutoMovieVector3 = point(8, 0);
    assert.deepEqual(
      funnelWalkingPortals(point(0, 0), [portal(2, 3, 6), portal(4, -6, -3), portal(6, 3, 6), goal(end)]),
      [point(0, 0), point(2, 3), point(4, -3), point(6, 3), end],
    );
  });

  test("returns the start and the goal alone when the goal is the only portal", () => {
    const start: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const path: IAutoMovieVector3[] = funnelWalkingPortals(start, [goal(point(4, 3))]);
    assert.deepEqual(path, [start, point(4, 3)]);
    assert.notEqual(path[0], start);
  });

  test("keeps a single point when the goal sits on the start", () => {
    assert.deepEqual(funnelWalkingPortals(point(1, 1), [goal(point(1, 1))]), [point(1, 1)]);
  });
});
