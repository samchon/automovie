import type { IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareClipSample } from "./prepareClipSample";

function clip(keyframes: IAutoMovieMotion["keyframes"]): IAutoMovieMotion {
  return { id: "region", skeleton: "rig", duration: 1, loop: "none", keyframes };
}

describe("prepareClipSample", (): void => {
  test("samples an admitted clip at its keys", (): void => {
    const sample = prepareClipSample(
      clip([0, 1].map((time: number) => ({
        time,
        pose: { skeleton: "rig", root: null, joints: [{ bone: "spine" as const, flexion: 30 * time, abduction: null, twist: null }] },
        expression: null,
        easing: "linear" as const,
        bezier: null,
      }))),
    );
    assert.equal(sample(1).pose.joints[0]!.flexion, 30);
    assert.equal(sample(0.5).pose.joints[0]!.flexion, 15);
  });

  test("defers an admission error to the first read and replays the same error", (): void => {
    let sample: ReturnType<typeof prepareClipSample> | undefined;
    assert.doesNotThrow((): void => {
      sample = prepareClipSample(clip([]));
    });
    let first: unknown;
    let second: unknown;
    try {
      sample!(0);
    } catch (error) {
      first = error;
    }
    try {
      sample!(1);
    } catch (error) {
      second = error;
    }
    assert.ok(first instanceof Error);
    assert.equal(second, first);
  });
});
