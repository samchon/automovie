import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { crawlTrajectory } from "./crawlTrajectory";

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-12;
}

describe("crawlTrajectory", () => {
  const prints: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0.3 },
    { x: 0.02, y: 0, z: 0.6 },
  ];
  const trajectory = crawlTrajectory({
    first: prints[0]!,
    print: (cycle: number): IAutoMovieVector3 => prints[cycle]!,
    swings: [
      { start: 1, end: 1.5 },
      { start: 2.2, end: 2.7 },
    ],
    swing: 0.5,
    height: 0.04,
  });

  test("rests on each print between swings, before the first and after the last", () => {
    for (const [t, print] of [
      [0, 0],
      [0.99, 0],
      [1.5, 1],
      [2, 1],
      [2.7, 2],
      [9, 2],
    ] as const)
      assert.ok(close(trajectory(t), prints[print]!), `${t}`);
  });

  test("lifts by the swing height at mid-swing, half-way along the minimum-jerk step", () => {
    // The minimum-jerk share is 1/2 at the middle and the lift 4h·u(1−u) = h.
    assert.ok(close(trajectory(1.25), { x: 0, y: 0.04, z: 0.15 }));
    assert.ok(close(trajectory(2.45), { x: 0.01, y: 0.04, z: 0.45 }));
  });

  test("reads the same point in any order", () => {
    const times: number[] = [2.45, 0.2, 1.25, 2.45, 1.4, 0.2];
    const first: IAutoMovieVector3[] = times.map(trajectory);
    const again: IAutoMovieVector3[] = [...times].reverse().map(trajectory).reverse();
    assert.deepEqual(again, first);
  });
});
