import type { IAutoMovieMesh, IAutoMovieQuaternion, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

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
const wayOf = (lines: typeof BONES, degrees: number): Float64Array => {
  const offsets: Float64Array = new Float64Array(POINTS.length);
  prepareSkinHold(mesh(), lines, bones(0))(bones(degrees), offsets);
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
    const way = (lines: typeof BONES): number => Math.hypot(...wayOf(lines, 90).slice(0, 3));
    assert.equal(way([]), 0);
    // The original boom ends at the pivot on this side. A brace from
    // the pivot to the rest point makes the point leave both bones.
    const post = BONES[0]!;
    const brace = { joint: "boom", pieces: [{ from: { x: 0, y: 1, z: 0 }, to: { x: 0.2, y: 0.6, z: 0 } }] };
    assert.ok(way([post]) > 0);
    assert.ok(way([post]) < way([post, brace]) / 2);
  });
});
