import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeHumanRoot } from "./placeHumanRoot";

describe("placeHumanRoot", (): void => {
  const posture = (yaw: number): IAutoMovieMotionHumanPosture => ({
    root: { x: 1, y: 0.9, z: 2 },
    yaw,
    pitch: 5,
    roll: 0,
    joints: { spine: [10, 0, 0] },
    limbs: {},
  });
  const close = (actual: number, expected: number): void =>
    assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} vs ${expected}`);

  test("moves the root along the heading it had, then turns the heading", (): void => {
    const placed: IAutoMovieMotionHumanPosture = placeHumanRoot(posture(0), {
      point: { x: 0, y: -0.1, z: 0.5 },
      yaw: 30,
    });
    close(placed.root.x, 1);
    close(placed.root.y, 0.8);
    close(placed.root.z, 2.5);
    assert.equal(placed.yaw, 30);
  });

  test("reads a forward step along the turned heading", (): void => {
    // Heading 90° faces +x: a step forward advances along +x.
    const placed: IAutoMovieMotionHumanPosture = placeHumanRoot(posture(90), {
      point: { x: 0, y: 0, z: 0.5 },
      yaw: 0,
    });
    close(placed.root.x, 1.5);
    close(placed.root.z, 2);
  });

  test("keeps every other channel of the posture", (): void => {
    const placed: IAutoMovieMotionHumanPosture = placeHumanRoot(posture(0), {
      point: { x: 0, y: 0, z: 0 },
      yaw: 0,
    });
    assert.equal(placed.pitch, 5);
    assert.deepEqual(placed.joints, { spine: [10, 0, 0] });
  });
});
