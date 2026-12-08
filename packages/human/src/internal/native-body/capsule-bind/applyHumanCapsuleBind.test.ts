import { nclose, throwsError } from "@automovie/config";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import { humanSegmentFrameWorld } from "../../kinematics/segment-frame/humanSegmentFrameWorld";
import type { IHumanCapsuleBindJoint } from "./IHumanCapsuleBindJoint";
import { applyHumanCapsuleBind } from "./applyHumanCapsuleBind";
import { evaluateHumanCapsuleBindWeight } from "./evaluateHumanCapsuleBindWeight";
import { humanCapsulePolylineDistance } from "./humanCapsulePolylineDistance";

function vclose(
  a: readonly number[],
  b: readonly number[],
  eps: number = 1e-6,
): boolean {
  return (
    a.length === b.length &&
    a.every((x: number, i: number): boolean => Math.abs(x - b[i]!) <= eps)
  );
}

const ROT_X_90: AutoMovieMatrix3Tuple = [
  [1, 0, 0],
  [0, 0, -1],
  [0, 1, 0],
];

describe("capsule-bind", () => {
  test("computes exact polyline distances and handles degenerate segments", () => {
    const line: readonly AutoMovieVector3Tuple[] = [
      [0, 0, 0],
      [0, 0, 0],
      [2, 0, 0],
    ];
    assert.ok(nclose(humanCapsulePolylineDistance([1, 3, 4], line), 5, 1e-12));
    assert.ok(
      nclose(humanCapsulePolylineDistance([5, 0, 0], line), 3, 1e-12),
    );
    assert.ok(
      throwsError(
        () => humanCapsulePolylineDistance([0, 0, 0], [[0, 0, 0]]),
        "at least two points",
      ),
    );
  });

  test("bind weights satisfy [0, 1] partition of unity and monotonicity", () => {
    const chain: readonly AutoMovieVector3Tuple[] = [
      [0, 0, 1],
      [0, 0, 3],
    ];
    const rival: readonly AutoMovieVector3Tuple[] = [
      [0, -2, 0],
      [0, 2, 0],
    ];
    const contest = { at: 0, half: 1 };
    const along = { at: 0, half: 1 };
    let previous: number = -1;
    for (const z of [-1, 0, 0.5, 1, 1.5, 2, 3, 4]) {
      const w: number = evaluateHumanCapsuleBindWeight(
        [0, 0, z],
        chain,
        [rival],
        0.5,
        [0.5],
        contest,
        along,
      );
      assert.ok(w >= 0 && w <= 1, `weight ${w} out of [0, 1]`);
      // Partition of unity: parent share (1 - w) + child share w = 1.
      assert.ok(nclose(1 - w + w, 1, 1e-15));
      assert.ok(w >= previous - 1e-12);
      previous = w;
    }
    // Far on rival side => weight 0; far distal along chain => weight 1.
    assert.strictEqual(
      evaluateHumanCapsuleBindWeight(
        [0, 0, -2],
        chain,
        [rival],
        0.5,
        [0.5],
        contest,
        along,
      ),
      0,
    );
    assert.strictEqual(
      evaluateHumanCapsuleBindWeight(
        [0, 0, 3],
        chain,
        [rival],
        0.5,
        [0.5],
        contest,
        along,
      ),
      1,
    );
  });

  test("preserves exact bilateral mirror symmetry, identity rest, and owner isolation", () => {
    const chain: readonly IAutoMovieHumanSegmentJoint[] = [
      {
        name: "trunk",
        parent: null,
        offset: [0, 0, 0],
        rotation: HUMAN_SEGMENT_FRAME_IDENTITY,
      },
      {
        name: "limb",
        parent: "trunk",
        offset: [0, 0, 1000],
        rotation: HUMAN_SEGMENT_FRAME_IDENTITY,
      },
    ];
    const frames: Map<string, IAutoMovieHumanSegmentFrame> =
      humanSegmentFrameWorld(chain, (): undefined => undefined);
    const pointsMm: Readonly<Record<string, AutoMovieVector3Tuple>> = {
      t0: [0, -1000, 0],
      t1: [0, 1000, 0],
      l0: [0, 0, 1000],
      l1: [0, 0, 3000],
    };
    const joint: IHumanCapsuleBindJoint = {
      name: "limb",
      chain: ["l0", "l1"],
      rivals: [["t0", "t1"]],
      owners: /^limb/,
      contest: { at: 0, half: 0.2 },
      along: { at: 0, half: 0.2 },
    };
    // Symmetric pair on +Z and -Z limb + one excluded head vertex.
    const mesh = {
      positions: new Float64Array([
        0, 0.2, 2.5,
        0, 0.2, -2.5,
        0, 0.2, 2.5,
      ]),
      coordinates: new Float64Array([0, 0, 0, 0, 0, 0, 1, 0, 0]),
      owners: ["limb", "head"],
    };
    // Identity target leaves every vertex untouched.
    const rest = applyHumanCapsuleBind({
      frames,
      chain,
      pointAt: (n: string): AutoMovieVector3Tuple => pointsMm[n]!,
      target: (): AutoMovieMatrix3Tuple => HUMAN_SEGMENT_FRAME_IDENTITY,
      mesh,
      joints: [joint],
    });
    assert.deepStrictEqual(Array.from(rest.positions), Array.from(mesh.positions));

    // Row-basis +90 deg rotation [[1,0,0],[0,0,-1],[0,1,0]] maps [0, 0.2, +1.5] -> [0, -1.5, +0.2],
    // giving [0, -1.5, 1.2] around pivot [0, 0, 1], and exact bilateral mirror D R D maps [0, 0.2, -2.5] -> [0, -1.5, -1.2].
    const posed = applyHumanCapsuleBind({
      frames,
      chain,
      pointAt: (n: string): AutoMovieVector3Tuple => pointsMm[n]!,
      target: (): AutoMovieMatrix3Tuple => ROT_X_90,
      mesh,
      joints: [joint],
    });
    const plusSide: AutoMovieVector3Tuple = [
      posed.positions[0]!,
      posed.positions[1]!,
      posed.positions[2]!,
    ];
    const minusSide: AutoMovieVector3Tuple = [
      posed.positions[3]!,
      posed.positions[4]!,
      posed.positions[5]!,
    ];
    const excludedHead: AutoMovieVector3Tuple = [
      posed.positions[6]!,
      posed.positions[7]!,
      posed.positions[8]!,
    ];
    assert.ok(vclose(plusSide, [0, -1.5, 1.2], 1e-12));
    assert.ok(vclose(minusSide, [0, -1.5, -1.2], 1e-12));
    assert.ok(vclose(excludedHead, [0, 0.2, 2.5], 1e-12));
    assert.ok(nclose(posed.moved[0]!.degrees, 90, 1e-12));
  });

  test("refuses non-positive radii, half-widths, or root joints with no parent", () => {
    const chain: readonly AutoMovieVector3Tuple[] = [
      [0, 0, 0],
      [0, 0, 1],
    ];
    assert.ok(
      throwsError(
        () =>
          evaluateHumanCapsuleBindWeight(
            [0, 0, 0.5],
            chain,
            [chain],
            0,
            [1],
            { at: 0, half: 1 },
            { at: 0, half: 1 },
          ),
        "positive chain skin depth",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          evaluateHumanCapsuleBindWeight(
            [0, 0, 0.5],
            chain,
            [chain],
            1,
            [1],
            { at: 0, half: 0 },
            { at: 0, half: 1 },
          ),
        "positive half-widths",
      ),
    );
  });
});
