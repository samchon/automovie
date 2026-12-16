import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieMatrix3Tuple, AutoMovieVector3Tuple, IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import type { AutoMovieHumanSegmentScaling } from "../../../generation/anatomy/AutoMovieHumanSegmentScaling";
import { humanSegmentFrameWorld } from "../segment-frame/humanSegmentFrameWorld";
import { humanSegmentScalingChain } from "./humanSegmentScalingChain";

const ROTATION: AutoMovieMatrix3Tuple = [
  [0, -1, 0],
  [1, 0, 0],
  [0, 0, 1],
];

describe("humanSegmentScalingChain", () => {
  for (const ratio of [NaN, Infinity, Number.MAX_VALUE])
    test(`refuses an unusable joint scale of ${ratio}`, () => {
      assert.throws(
        (): readonly IAutoMovieHumanSegmentJoint[] =>
          humanSegmentScalingChain(joints(), new Map([["shoulder", { type: "uniform", ratio }]])),
        /shoulder/,
      );
    });

  test("rejects a mapped shoulder with a nonfinite coordinate", () => {
    const edit: AutoMovieHumanSegmentScaling.IOffset = {
      type: "offset",
      transform: (): AutoMovieVector3Tuple => [0, 0, NaN],
    };
    assert.throws(
      (): readonly IAutoMovieHumanSegmentJoint[] =>
        humanSegmentScalingChain(joints(), new Map([["shoulder", edit]])),
      /shoulder/,
    );
  });

  test("carries a unilateral pivot edit through a raised arm in a rotated chest", () => {
    const chain: IAutoMovieHumanSegmentJoint[] = [
      { name: "thorax", parent: null, offset: [0, 1400, 0], rotation: ROTATION },
      { name: "left", parent: "thorax", offset: [0, 0, 150], rotation: ROTATION },
      { name: "right", parent: "thorax", offset: [0, 0, -150], rotation: ROTATION },
      { name: "elbow", parent: "left", offset: [0, -280, 0], rotation: ROTATION },
      { name: "wrist", parent: "elbow", offset: [0, -240, 0], rotation: ROTATION },
    ];
    const edit: AutoMovieHumanSegmentScaling.IOffset = {
      type: "offset",
      transform: (): AutoMovieVector3Tuple => [10, 0, 175],
    };
    const moved: readonly IAutoMovieHumanSegmentJoint[] =
      humanSegmentScalingChain(chain, new Map([["left", edit]]));
    const frames: ReturnType<typeof humanSegmentFrameWorld> =
      humanSegmentFrameWorld(moved, (): undefined => undefined);
    // Exact quarter turns carry the 10 mm chest-local x edit to world y.
    // The raised arm extends up 280 mm and bends toward negative x by 240 mm.
    function check(name: string, expected: AutoMovieVector3Tuple): void {
      const point: AutoMovieVector3Tuple = frames.get(name)!.origin;
      expected.forEach((value: number, axis: number): void => {
        assert.ok(Math.abs(point[axis]! - value) === 0, name);
      });
    }
    check("left", [0, 1410, 175]);
    check("right", [0, 1400, -150]);
    check("elbow", [0, 1690, 175]);
    check("wrist", [-240, 1690, 175]);
  });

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
