import type { IAutoMovieMotionInterval, IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stageOne } from "../test/stageOne";
import { cutSkinSteps } from "./cutSkinSteps";

type Joint = NonNullable<IAutoMovieRig["joints"]>[number];

function at(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

/** An arm that turns about the up axis at the origin of the body. */
const ARM: Joint = { id: "arm", parent: "body", child: "arm", frame: at(0),
  motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] } };

function steps(motion: IAutoMovieStagedMotion, longest: number, interval: IAutoMovieMotionInterval = motion.interval): ReturnType<typeof cutSkinSteps> {
  return cutSkinSteps({ motion, body: 0, interval, longest });
}

describe("cutSkinSteps", (): void => {
  test("takes the longest step however quick the motion is", (): void => {
    for (const speed of [0, 30, 3000]) {
      const swing: IAutoMovieStagedMotion = stageOne({ links: ["body", "arm"], joints: [ARM] }, [{ times: [0, 1], coefficients: [0, speed, 0, 0] }]);
      assert.deepEqual(steps(swing, 0.25), [{ start: 0, end: 1, count: 4 }]);
      assert.deepEqual(steps(swing, 0.4), [{ start: 0, end: 1, count: 3 }]);
    }
  });

  test("cuts at a jump, not at a smooth knot, and leaves out what does not exist", (): void => {
    const joints: readonly Joint[] = [ARM];
    const jump: IAutoMovieStagedMotion = stageOne({ links: ["body", "arm"], joints }, [{ times: [0, 1, 3, 4], coefficients: [0, 0, 0, 0, 30, 0, 0, 0, 30, 0, 0, 0] }]);
    assert.deepEqual(steps(jump, 9), [{ start: 0, end: 1, count: 1 }, { start: 1, end: 4, count: 1 }]);
    assert.deepEqual(steps(jump, 9, { start: 2, end: 2 }), [{ start: 2, end: 2, count: 1 }]);
    const late: IAutoMovieStagedMotion = stageOne({ links: ["body", "arm"], joints }, [{ times: [0, 4], coefficients: [30, 0, 0, 0] }], { start: 1, end: 3 });
    assert.deepEqual(steps(late, 9), [{ start: 1, end: 3, count: 1 }]);
  });
});
