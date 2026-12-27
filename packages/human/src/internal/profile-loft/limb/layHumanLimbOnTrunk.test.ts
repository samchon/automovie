import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { layHumanLimbOnTrunk } from "./layHumanLimbOnTrunk";

/** Parallel round sections in millimetres, offset to put the bone close to one side. */
function cylinder(center: number, radius: number): IHumanLimbTube {
  return {
    reach: { from: 0, root: 0, tip: 1, to: 2, depth: 0.6, band: { from: 1, to: 0, near: 0.3 } },
    girdle: radius,
    frame: (place) => ({ origin: [center, 0, place], side: [1, 0, 0], front: [0, 1, 0], along: [0, 0, 1] }),
    at: (place, turn) => [
      center + radius * AutoMovieGeometryMath.cos(turn * Math.PI / 180),
      radius * AutoMovieGeometryMath.sin(turn * Math.PI / 180), place,
    ],
    placeOf: ([, , z]) => z,
    bearing: ([x, y]) => {
      const length: number = AutoMovieGeometryMath.hypot(x - center, y);
      return { direction: AutoMovieGeometryMath.atan2(y, x - center) * 180 / Math.PI, out: [(x - center) / length, y / length, 0] };
    },
    over: ([x, y]) => AutoMovieGeometryMath.hypot(x - center, y) - radius,
  };
}

test("the inward crossing lies between the skin and its bone even beyond the outward search", (): void => {
  const limb = cylinder(0, 40);
  const heel = cylinder(-16, 24);
  // The outside reaches 40 mm, the heel reaches 8 mm. A 30 mm search falls 2 mm short.
  for (const [place, x] of [[0, 40], [0.5, 24], [1, 8], [2, 3.2]] as const) {
    const point = layHumanLimbOnTrunk(limb, heel, place, 0);
    assert.ok(Math.abs(point[0] - x) < 1e-9);
    assert.deepEqual(point.slice(1), [0, place]);
  }
  // Even when a longer search would leave through the opposite side.
  assert.equal(layHumanLimbOnTrunk({ ...limb, girdle: 80 }, cylinder(0, 6), 1, 0)[0], 6);
});
