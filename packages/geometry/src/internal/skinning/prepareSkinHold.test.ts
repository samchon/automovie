import type { IAutoMovieMesh, IAutoMovieQuaternion, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISkinHoldRule } from "./ISkinHoldRule";
import { prepareSkinHold } from "./prepareSkinHold";
import { prepareSkinMesh } from "./prepareSkinMesh";

/** A post of one metre and a boom that starts on its top and turns there about +Z. */
function bones(degrees: number): IAutoMovieResolvedBone[] {
  const angle: number = (degrees * Math.PI) / 360;
  return (["post", "boom"] as const).map((bone): IAutoMovieResolvedBone => {
    const turn: IAutoMovieQuaternion = bone === "post"
      ? { x: 0, y: 0, z: 0, w: 1 }
      : { x: 0, y: 0, z: Math.sin(angle), w: Math.cos(angle) };
    return { bone, localRotation: turn, worldPosition: { x: 0, y: bone === "post" ? 0 : 1, z: 0 }, worldRotation: turn };
  });
}

/** A point below the joint, one on the boom, a single-bone copy of the first, and one inside the bend. */
const POINTS: number[] = [0.2, 0.6, 0, 0, 1.2, 0, 0.2, 0.6, 0, -0.2, 1.1, 0];

function mesh(): IAutoMovieMesh {
  return {
    positions: POINTS,
    normals: null,
    uvs: null,
    indices: null,
    skin: {
      joints: ["post", "boom"],
      method: "dual-quaternion",
      influences: 2,
      boneIndices: [0, 1, 0, 1, 0, 1, 0, 1],
      weights: [0.5, 0.5, 0.5, 0.5, 1, 0, 0.5, 0.5],
    },
  } as unknown as IAutoMovieMesh;
}

// Both bones run along +Y at rest, the boom from the joint on.
const BONES = [
  { joint: "post", pieces: [{ from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 1, z: 0 } }] },
  { joint: "boom", pieces: [{ from: { x: 0, y: 1, z: 0 }, to: { x: 0, y: 2, z: 0 } }] },
];

/** The way back of every point at one bend. */
const wayOf = (lines: typeof BONES, degrees: number, rule?: ISkinHoldRule): Float64Array => {
  const offsets: Float64Array = new Float64Array(POINTS.length);
  prepareSkinHold(mesh(), lines, bones(0), rule)(bones(degrees), offsets);
  return offsets;
};

/** Where one point lies at a bend, with its way back or without. */
const at = (held: boolean, degrees: number, v: number): number[] => {
  const way: Float64Array = wayOf(held ? BONES : [], degrees);
  return prepareSkinMesh({ ...mesh(), positions: POINTS.map((value, i) => value + way[i]!) }, bones(0))(
    bones(degrees),
  ).slice(3 * v, 3 * v + 3);
};

describe("prepareSkinHold", (): void => {
  test("a pose at rest moves nothing", (): void => {
    assert.ok(wayOf(BONES, 0).every((value) => Math.abs(value) < 1e-12));
  });

  test("a bend pulls points back towards the bones they leave", (): void => {
    // Turned by 90 degrees towards -X, half of the turn takes the point out to +X.
    const [free]: number[] = at(false, 90, 0);
    const [kept]: number[] = at(true, 90, 0);
    assert.ok(free! > 0.4);
    assert.ok(kept! < free! - 0.05 && kept! > 0.2);
    // The boom turns twice as far as its point, which ends up above it.
    assert.ok(at(true, 90, 1)[1]! < at(false, 90, 1)[1]!);
  });

  test("a point no farther from its bones than at rest stays, and so does one of a single bone", (): void => {
    for (const v of [3, 2])
      at(true, 90, v).forEach((value, k): void => {
        assert.ok(Math.abs(value - at(false, 90, v)[k]!) < 1e-12);
      });
  });

  test("a joint without a bone asks for nothing and holds the way back small", (): void => {
    const way = (lines: typeof BONES, rule?: ISkinHoldRule): number =>
      Math.hypot(...wayOf(lines, 90, rule).slice(0, 3));
    assert.equal(way([]), 0);
    // The original boom ends at the pivot on this side. A brace from
    // the pivot to the rest point makes the point leave both bones.
    const post = BONES[0]!;
    const brace = { joint: "boom", pieces: [{ from: { x: 0, y: 1, z: 0 }, to: { x: 0.2, y: 0.6, z: 0 } }] };
    assert.ok(way([post]) > 0);
    assert.ok(way([post]) < way([post, brace]) / 2);
    // Half of a turn by 90 degrees takes the point 0.6 / sqrt(2) m from the post, which has half of it.
    const plain: number = (0.6 / Math.SQRT2 - 0.2) / 2;
    assert.ok(Math.abs(way([post]) - plain) < 1e-12);
    // A power mean of exponent `p` over one excess of share 1/2 gives `(1/2)^(1/p)` of it.
    for (const halvings of [1, 2])
      assert.ok(Math.abs(way([post], { halvings }) - 2 * plain * 0.5 ** (2 ** halvings)) < 1e-12);
  });

  test("a piece whose squared length overflows or underflows holds a point as its ends say", (): void => {
    const way = (length: number): number =>
      Math.hypot(...wayOf(
        [{ joint: "post", pieces: [{ from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: length, z: 0 } }] }], 90,
      ).subarray(0, 3));
    // Half of a turn by 90 degrees takes the point to this height, 0.6 / sqrt(2) m from the line of the post.
    // The post has half of the point.
    const height: number = 1 - 0.2 / Math.SQRT2;
    const beside: number = (0.6 / Math.SQRT2 - 0.2) / 2;
    for (const length of [1, 1e200]) assert.ok(Math.abs(way(length) - beside) < 1e-12, `${length}`);
    // The shortest pieces are a point at the foot of the post.
    const above: number = (Math.hypot(0.6 / Math.SQRT2, height) - Math.hypot(0.2, 0.6)) / 2;
    for (const length of [0, 1e-200]) assert.ok(Math.abs(way(length) - above) < 1e-12, `${length}`);
  });

  test("a linear blend that a half turn collapses tells how far the way back stays short", (): void => {
    // The half turn takes the first point to the joint, 0.4 m from the end of this post. At rest it is
    // 0.2 m from it, and the post has half of the point.
    const post = { joint: "post", pieces: [{ from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0.6, z: 0 } }] };
    for (const [method, short] of [["linear", 0.1], ["dual-quaternion", 0]] as const) {
      const skinned: IAutoMovieMesh = { ...mesh(), skin: { ...mesh().skin!, method } };
      const hold = prepareSkinHold(skinned, [post, BONES[1]!], bones(0));
      const offsets: Float64Array = new Float64Array(POINTS.length);
      const answer: number = hold(bones(180), offsets);
      assert.ok(Math.abs(answer - short) < 1e-12, `${method}: ${answer}`);
      // Nothing in the plane of the turn can be reached by the collapsed blend.
      if (method === "linear") assert.ok(Math.hypot(...offsets.subarray(0, 3)) < 1e-9);
      assert.equal(hold(bones(0), new Float64Array(POINTS.length)), 0);
    }
  });

  test("a pose takes the same way back after any other pose", (): void => {
    const hold = prepareSkinHold(mesh(), BONES, bones(0));
    for (const degrees of [90, 0, 60, -45, 90]) {
      const offsets: Float64Array = new Float64Array(POINTS.length);
      hold(bones(degrees), offsets);
      assert.deepEqual(offsets, wayOf(BONES, degrees), `${degrees} degrees`);
    }
  });
});
