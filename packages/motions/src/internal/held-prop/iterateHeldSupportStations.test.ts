import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { iterateHeldSupportStations } from "./iterateHeldSupportStations";

const GRIP: IAutoMovieMotionHumanGrasp.ITarget = {
  point: { x: 3, y: 1, z: 0 },
  axis: { x: 0, y: 0, z: 1 },
  approach: { x: 0, y: -1, z: 0 },
  grip: "power",
  width: 0.02,
  colliders: [],
};

test("tries the authored grip before its nearer and farther support stations", (): void => {
  const points = Array.from(
    new Map(
      Array.from(
        iterateHeldSupportStations(GRIP, 0.8),
        ({ station, grip }) => [station, grip.point] as const,
      ),
    ).values(),
  );
  assert.deepEqual(points, [
    { x: 3, y: 1, z: 0 },
    { x: 3, y: 1, z: -0.2 },
    { x: 3, y: 1, z: 0.2 },
    { x: 3, y: 1, z: -0.4 },
    { x: 3, y: 1, z: 0.4 },
  ]);
});

test("keeps a point grip at its authored place for every attempted tilt", (): void => {
  const attempts = Array.from(iterateHeldSupportStations(GRIP, 0));
  assert.ok(attempts.length > 1);
  for (const { station, grip } of attempts) {
    assert.equal(station, 0);
    assert.equal(grip, GRIP);
  }
});
