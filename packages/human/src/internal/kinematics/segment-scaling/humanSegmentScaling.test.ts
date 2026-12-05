import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import type { AutoMovieHumanSegmentScaling } from "../../../generation/AutoMovieHumanSegmentScaling";
import { humanSegmentScalingChain } from "./humanSegmentScalingChain";
import { humanSegmentScalingSpread } from "./humanSegmentScalingSpread";

const ROTATION: AutoMovieMatrix3Tuple = [
  [0, -1, 0],
  [1, 0, 0],
  [0, 0, 1],
];

describe("segment offset scaling", () => {
  test("scales two oblique components and retains the third", () => {
    const a: AutoMovieVector3Tuple = [3 / 5, 4 / 5, 0];
    const b: AutoMovieVector3Tuple = [-4 / 5, 3 / 5, 0];
    const scale = humanSegmentScalingSpread(a, b, 2, 0.5);

    // The input is 5a + 10b + (0, 0, 3), so the output is 10a + 5b + (0, 0, 3).
    const actual = scale([-5, 10, 3]);
    const expected: AutoMovieVector3Tuple = [2, 11, 3];
    for (const axis of [0, 1, 2] as const)
      assert(Math.abs(actual[axis] - expected[axis]) <= 1e-12);

    const unchanged: AutoMovieVector3Tuple = [2, 4, 8];
    assert.strictEqual(humanSegmentScalingSpread(a, b, 1, 1)(unchanged), unchanged);
  });

  test("refuses nonpositive ratios and nonorthonormal references", () => {
    for (const [along, across] of [[0, 1], [1, -1]] as const)
      assert.throws(
        () => humanSegmentScalingSpread([1, 0, 0], [0, 1, 0], along, across),
        /ratios must be positive/,
      );
    assert.throws(
      () => humanSegmentScalingSpread([2, 0, 0], [0, 1, 0], 1, 1),
      /axes must be unit and square/,
    );
    assert.throws(
      () => humanSegmentScalingSpread([1, 0, 0], [-1, 0, 0], 1, 1),
      /axes must be unit and square/,
    );
  });

  test("replaces only the offsets requested by uniform and mapped edits", () => {
    const [root, shoulder, hand, tip] = joints();
    const original = [root, shoulder, hand, tip];
    const scales = new Map<string, AutoMovieHumanSegmentScaling.IScale>([
      ["shoulder", { type: "uniform", ratio: 2 }],
      [
        "hand",
        { type: "offset", transform: humanSegmentScalingSpread([0, 1, 0], [0, 0, 1], 2, 0.5) },
      ],
    ]);
    const scaled = humanSegmentScalingChain(original, scales);

    assert.strictEqual(scaled[0], root);
    assert.strictEqual(scaled[3], tip);
    assert.deepEqual(scaled[1], { ...shoulder, offset: [0, 8, 0] });
    assert.deepEqual(scaled[2], { ...hand, offset: [2, 6, 2] });
    assert.strictEqual(scaled[1]!.rotation, ROTATION);
    assert.strictEqual(scaled[2]!.rotation, ROTATION);
    assert.deepEqual(hand.offset, [2, 3, 4]);
  });

  test("returns the original chain for identity edits and refuses invalid edits", () => {
    const original = joints();
    assert.strictEqual(humanSegmentScalingChain(original, new Map()), original);
    const scales = new Map<string, AutoMovieHumanSegmentScaling.IScale>([
      ["shoulder", { type: "uniform", ratio: 1 }],
      ["hand", { type: "offset", transform: (position) => position }],
    ]);
    assert.strictEqual(humanSegmentScalingChain(original, scales), original);
    assert.throws(
      () => humanSegmentScalingChain(original, new Map([["missing", { type: "uniform", ratio: 1 }]])),
      /chain lacks: missing/,
    );
    assert.throws(
      () => humanSegmentScalingChain(original, new Map([["hand", { type: "uniform", ratio: 0 }]])),
      /length ratio must be positive: hand/,
    );
  });
});

function joints(): [
  IAutoMovieHumanSegmentJoint,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieHumanSegmentJoint,
] {
  return [
    { name: "root", parent: null, offset: [0, 0, 0], rotation: ROTATION },
    { name: "shoulder", parent: "root", offset: [0, 4, 0], rotation: ROTATION },
    { name: "hand", parent: "shoulder", offset: [2, 3, 4], rotation: ROTATION },
    { name: "tip", parent: "hand", offset: [0, 2, 0], rotation: ROTATION },
  ];
}
