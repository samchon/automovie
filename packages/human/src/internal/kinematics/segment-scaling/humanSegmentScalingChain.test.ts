import type { AutoMovieMatrix3Tuple, AutoMovieVector3Tuple, IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieHumanSegmentScaling } from "../../../generation/AutoMovieHumanSegmentScaling";
import { humanSegmentScalingChain } from "./humanSegmentScalingChain";

const ROTATION: AutoMovieMatrix3Tuple = [
  [0, -1, 0],
  [1, 0, 0],
  [0, 0, 1],
];

describe("humanSegmentScalingChain", () => {
  test("replaces only the offsets requested by uniform and mapped edits", () => {
    const [root, shoulder, hand, tip] = joints();
    const halve = (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [p[0], 2 * p[1], p[2] / 2];
    const scales: Map<string, AutoMovieHumanSegmentScaling.IScale> = new Map([
      ["shoulder", { type: "uniform", ratio: 2 }],
      ["hand", { type: "offset", transform: halve }],
    ]);
    const scaled: readonly IAutoMovieHumanSegmentJoint[] = humanSegmentScalingChain([root, shoulder, hand, tip], scales);

    assert.strictEqual(scaled[0], root);
    assert.strictEqual(scaled[3], tip);
    assert.deepEqual(scaled[1], { ...shoulder, offset: [0, 8, 0] });
    assert.deepEqual(scaled[2], { ...hand, offset: [2, 6, 2] });
    assert.strictEqual(scaled[1]?.rotation, ROTATION);
    assert.deepEqual(hand.offset, [2, 3, 4]);
  });

  test("returns the given chain when no edit changes an offset", () => {
    const original: IAutoMovieHumanSegmentJoint[] = joints();
    assert.strictEqual(humanSegmentScalingChain(original, new Map()), original);
    const scales: Map<string, AutoMovieHumanSegmentScaling.IScale> = new Map([
      ["shoulder", { type: "uniform", ratio: 1 }],
      ["hand", { type: "offset", transform: (position: AutoMovieVector3Tuple): AutoMovieVector3Tuple => position }],
    ]);
    assert.strictEqual(humanSegmentScalingChain(original, scales), original);
  });

  test("refuses an absent joint and a nonpositive length ratio", () => {
    const original: IAutoMovieHumanSegmentJoint[] = joints();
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
