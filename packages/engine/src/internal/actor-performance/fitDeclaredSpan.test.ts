import type { IAutoMovieKeyframe, IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fitDeclaredSpan } from "./fitDeclaredSpan";

const motion: IAutoMovieMotion = {
  id: "nod",
  skeleton: "rig",
  duration: 2,
  loop: "none",
  keyframes: [0, 0.5, 2].map((time: number): IAutoMovieKeyframe => ({
    time,
    pose: { skeleton: "rig", root: null, joints: [] },
    expression: null,
    easing: "linear",
    bezier: null,
  })),
};

describe("fitDeclaredSpan", (): void => {
  test("keeps the synthesized length for an automatic span", (): void => {
    assert.equal(fitDeclaredSpan(motion, "auto"), motion);
  });

  test("scales the clock so the clip spans exactly the declared seconds", (): void => {
    const fitted: IAutoMovieMotion = fitDeclaredSpan(motion, 3);
    assert.equal(fitted.duration, 3);
    assert.deepEqual(fitted.keyframes.map((k: IAutoMovieKeyframe): number => k.time), [0, 0.75, 3]);
    assert.equal(motion.duration, 2);
  });
});
