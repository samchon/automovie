import type { IAutoMovieKeyframe, IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { padRestLeadIn } from "./padRestLeadIn";

function key(time: number): IAutoMovieKeyframe {
  return {
    time,
    pose: { skeleton: "rig", root: null, joints: [{ bone: "spine", flexion: 10, abduction: null, twist: null }] },
    expression: null,
    easing: "linear",
    bezier: null,
  };
}

function clip(times: number[]): IAutoMovieMotion {
  return { id: "late", skeleton: "rig", duration: times.at(-1)!, loop: "none", keyframes: times.map(key) };
}

describe("padRestLeadIn", (): void => {
  test("returns a clip that already starts at zero unchanged", (): void => {
    const early: IAutoMovieMotion = clip([0, 1]);
    assert.equal(padRestLeadIn(early), early);
    const nearly: IAutoMovieMotion = clip([1e-10, 1]);
    assert.equal(padRestLeadIn(nearly), nearly);
  });

  test("holds rest by a step key and pins a second rest key one microsecond before the start", (): void => {
    const late: IAutoMovieMotion = clip([2, 3]);
    const padded: IAutoMovieMotion = padRestLeadIn(late);
    assert.deepEqual(
      padded.keyframes.map((k: IAutoMovieKeyframe): [number, string, number] => [k.time, k.easing, k.pose.joints.length]),
      [[0, "step", 0], [2 - 1e-6, "linear", 0], [2, "linear", 1], [3, "linear", 1]],
    );
    assert.equal(padded.keyframes[0]!.pose.root, null);
    assert.equal(padded.keyframes[1]!.expression, null);
    assert.equal(padded.keyframes[2], late.keyframes[0]);
    assert.equal(late.keyframes.length, 2);
  });

  test("omits the pin when the start lies within one microsecond of zero", (): void => {
    const padded: IAutoMovieMotion = padRestLeadIn(clip([5e-7, 1]));
    assert.deepEqual(
      padded.keyframes.map((k: IAutoMovieKeyframe): number => k.time),
      [0, 5e-7, 1],
    );
  });
});
