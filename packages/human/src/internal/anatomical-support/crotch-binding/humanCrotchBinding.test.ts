import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBindingLimb,
  IAutoMovieHumanBindingPlane,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanCrotchBindingPlace } from "./humanCrotchBindingPlace";
import { humanCrotchBindingRelease } from "./humanCrotchBindingRelease";
import { humanCrotchBindingStart } from "./humanCrotchBindingStart";

const DOWN: AutoMovieVector3Tuple = [0, -1, 0];

describe("crotch binding ramp", () => {
  test("sends the initial release plane down the directed thigh", () => {
    const ramp = humanCrotchBindingStart([0.125, 1, 0], DOWN, 0.125);
    near(ramp.at, [0.125, 0.7875, 0]);
    assert.deepEqual(ramp.normal, DOWN);
    assert.equal(ramp.half, 0.075);
  });

  test("projects the midline and fits the release before the knee ramp", () => {
    const hip: AutoMovieVector3Tuple = [0.125, 1, 0.125];
    const downAndIn: AutoMovieVector3Tuple = [0, -3 / 5, -4 / 5];
    // The midline is 0.25 m down the axis. With a 0.25 m knee ramp
    // in a 0.75 m thigh, one quarter metre is left for the full release.
    const fitted = humanCrotchBindingRelease(hip, downAndIn, 0.75, 0.75, 0.25, 0.1875, 0.0625);
    assert.equal(fitted.half, 0.125);
    near(fitted.at, [0.125, 0.775, -0.175]);

    const minimum = humanCrotchBindingRelease(hip, downAndIn, 0.75, 0.75, 0.4375, 0.1875, 0.0625);
    assert.equal(minimum.half, 0.0625);
    near(minimum.at, [0.125, 0.8125, -0.125]);
  });

  test("edits the owning clearance plane and preserves it when no datum is available", () => {
    const thigh = limb([0, 1, 0], [0, 0.375, 0]);
    const knee = limb([0, 0.375, 0], [0, 0, 0]);
    const clear = plane(thigh.from, 0.0625);
    thigh.clear = clear;
    knee.planes.push(plane(knee.from, 0.125));
    thigh.kids.push(knee);
    humanCrotchBindingPlace(thigh, Infinity, 0.25);
    assert.deepEqual(clear.at, [0, 1, 0]);

    humanCrotchBindingPlace(thigh, 0.75, 0.25);
    assert.strictEqual(thigh.clear, clear);
    assert.deepEqual(clear.at, [0, 0.625, 0]);
    assert.equal(clear.half, 0.125);
    assert.equal(knee.planes[0]!.half, 0.125);
  });
});

function limb(
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
): IAutoMovieHumanBindingLimb {
  return {
    bone: "fixture",
    slot: 0,
    parent: null,
    from,
    to,
    near: 0.1,
    far: 0.05,
    turn: 0,
    planes: [],
    lips: null,
    midline: 0,
    clear: null,
    side: 1,
    rivals: [],
    own: [],
    contest: 0,
    kids: [],
  };
}

function plane(at: AutoMovieVector3Tuple, half: number): IAutoMovieHumanBindingPlane {
  return { at, normal: DOWN, half, step: (station) => station };
}

function near(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void {
  for (const axis of [0, 1, 2] as const)
    assert(
      Math.abs(actual[axis] - expected[axis]) <= 1e-12,
      `${actual} differs from ${expected}`,
    );
}
