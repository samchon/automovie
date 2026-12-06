import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITerrainGradePath } from "./ITerrainGradePath";
import { frameTerrainRouteEnd } from "./frameTerrainRouteEnd";

const PATH: ITerrainGradePath = {
  name: "lane",
  id: "terrain/paths/lane",
  radius: 1,
  shoulder: 1,
  maxSlope: undefined,
  points: [
    { x: 0, y: 0, z: 0 },
    { x: 3, y: 0, z: 4 },
  ],
  fixed: [false, false],
  segments: [],
};

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12, JSON.stringify(actual));
}

test("faces the start frame along the route and the end frame back out of it, upright", (): void => {
  const start = frameTerrainRouteEnd(PATH, { kind: "constant", value: 0 }, 0, 1);
  near(AutoMovieEngineQuaternion.rotateVector(start.rotation, { x: 0, y: 0, z: 1 }), { x: 0.6, y: 0, z: 0.8 });
  near(AutoMovieEngineQuaternion.rotateVector(start.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 1, z: 0 });
  // The end looks along the arrival direction, away from the previous waypoint.
  const end = frameTerrainRouteEnd(PATH, { kind: "constant", value: 0 }, 1, -1);
  near(AutoMovieEngineQuaternion.rotateVector(end.rotation, { x: 0, y: 0, z: 1 }), { x: 0.6, y: 0, z: 0.8 });
});

test("stands each frame on the ground's height at its waypoint", (): void => {
  const end = frameTerrainRouteEnd(PATH, { kind: "plane", originHeight: 1, slopeX: 0.5, slopeZ: 0.25 }, 1, -1);
  near(end.translation, { x: 3, y: 1 + 1.5 + 1, z: 4 });
});
