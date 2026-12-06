import type { AutoMovieVector3Tuple, IAutoMovieHumanBindingLimb, IAutoMovieHumanBindingPlane } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCrotchBindingPlace } from "./humanCrotchBindingPlace";

const DOWN: AutoMovieVector3Tuple = [0, -1, 0];

function limb(from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple): IAutoMovieHumanBindingLimb {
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
  return { at, normal: DOWN, half, step: (station: number): number => station };
}

describe("humanCrotchBindingPlace", () => {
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
