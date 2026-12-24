import type { IAutoMovieQuaternion, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { multiply } from "../rotation/quaternion";
import type { IHelperSegmentTwist } from "./IHelperSegmentTwist";
import { readSegmentTwists } from "./readSegmentTwists";

const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function frame(bone: IAutoMovieResolvedBone["bone"], rotation: IAutoMovieQuaternion): IAutoMovieResolvedBone {
  return {
    bone,
    worldPosition: { x: 0, y: 0, z: 0 },
    localRotation: rotation,
    worldRotation: rotation,
  };
}

const segment: IHelperSegmentTwist = {
  parent: { index: 0, align: identity },
  start: { index: 1, align: identity },
  end: null,
  helpers: [],
  carriesEnd: false,
};

test("a mirrored arm keeps its inherited roll at full forward elevation", () => {
  // Oblique half-turn with dominant forward flexion. One third along the
  // segment axis and the rest perpendicular. Reverse the whole quaternion
  // independently of mirroring the anatomical side.
  for (const side of [1, -1]) {
    const expected = side * Math.PI;
    for (const sign of [1, -1]) {
      for (const w of [0, Number.EPSILON, -Number.EPSILON]) {
        for (const parent of [identity, { x: 0.5, y: -0.5, z: 0.5, w: 0.5 }]) {
          const local = { x: sign * side / 3, y: 0, z: sign * Math.sqrt(8) / 3, w };
          const actual = readSegmentTwists([
            frame("rightShoulder", parent),
            frame("rightUpperArm", multiply(parent, local)),
          ], segment);
          assert.ok(Math.abs(actual.inherited - expected) < 1e-14);
        }
      }
    }
  }
});

test("a limb gives back its whole roll however far it swings", () => {
  for (const swing of [0, 60, 120, 170])
    for (const roll of [-100, -30, 45, 150])
      for (const around of [0, 50, 90]) {
        const s = Math.sin((swing * Math.PI) / 360);
        const a = (around * Math.PI) / 180;
        const r = (roll * Math.PI) / 360;
        const actual = readSegmentTwists([
          frame("rightShoulder", identity),
          frame("rightUpperArm", multiply(
            { x: 0, y: s * Math.cos(a), z: s * Math.sin(a), w: Math.cos((swing * Math.PI) / 360) },
            { x: Math.sin(r), y: 0, z: 0, w: Math.cos(r) },
          )),
        ], segment);
        assert.ok(Math.abs(actual.inherited - 2 * r) < 1e-12);
      }
});

test("either side of a resolved half-turn takes the nearest hemisphere", () => {
  for (const w of [1e-9, -1e-9]) {
    const result = readSegmentTwists([
      frame("rightShoulder", identity),
      frame("rightUpperArm", { x: 0.6, y: 0, z: 0.8, w }),
    ], segment);
    assert.equal(Math.sign(result.inherited), Math.sign(w));
  }
});
