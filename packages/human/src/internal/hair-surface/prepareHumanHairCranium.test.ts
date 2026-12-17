import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairCranium } from "./IHumanHairCranium";
import { prepareHumanHairCranium } from "./prepareHumanHairCranium";

type ISkin = Parameters<typeof prepareHumanHairCranium>[0];

/** A box head of given half extents about (0.02, 0, 0) with an ear on its right wall. */
function head(depth: number, height: number, breadth: number, wall: string = "trunk"): ISkin {
  const positions: number[] = [];
  const indices: number[] = [];
  const coordinates: number[] = [];
  function box(owner: number, low: AutoMovieVector3Tuple, high: AutoMovieVector3Tuple): void {
    const start: number = positions.length / 3;
    for (const y of [low[1], high[1]])
      for (const [x, z] of [[low[0], low[2]], [high[0], low[2]], [high[0], high[2]], [low[0], high[2]]] as const) {
        positions.push(x, y, z);
        coordinates.push(owner, 0, 0);
      }
    for (const corner of [
      4, 6, 5, 4, 7, 6, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3,
      0, 4, 5, 0, 5, 1, 3, 7, 4, 3, 4, 0, 0, 1, 2, 0, 2, 3,
    ]) indices.push(start + corner);
  }
  box(0, [0.02 - depth, -height, -breadth], [0.02 + depth, height, breadth]);
  box(1, [0.01, 0.03, breadth], [0.03, 0.06, breadth + 0.02]);
  function bone(name: IAutoMovieResolvedBone["bone"], x: number, y: number, z: number): IAutoMovieResolvedBone {
    return {
      bone: name, worldPosition: { x, y, z },
      localRotation: { x: 0, y: 0, z: 0, w: 1 }, worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  return {
    bodyMesh: { positions, indices, normals: null, uvs: null, skin: null },
    coordinates: Float64Array.from(coordinates),
    owners: [wall, "ear"],
    restBones: [
      bone("neck", 0, -0.3, 0), bone("head", 0.01, -0.05, 0),
      bone("leftEye", 0.09, 0, -0.03), bone("rightEye", 0.09, 0, 0.03),
    ],
  };
}

function close(actual: AutoMovieVector3Tuple | null, expected: AutoMovieVector3Tuple): void {
  assert.ok(actual !== null);
  // Decimetre coordinates through one ray and one triangle, in binary64.
  actual.forEach((value: number, k: number): void => assert.ok(nclose(value, expected[k]!, 1e-12)));
}

test("the cranium measures each head's own half widths at eye height", (): void => {
  for (const [depth, height, breadth, wall] of [
    [0.1, 0.12, 0.08, "trunk"], [0.09, 0.14, 0.085, "head.mass"],
  ] as const) {
    const cranium: IHumanHairCranium = prepareHumanHairCranium(head(depth, height, breadth, wall));
    close(cranium.centre, [0.02, 0, 0]);
    assert.ok(nclose(cranium.depth, depth, 1e-12));
    assert.ok(nclose(cranium.breadth, breadth, 1e-12));
    assert.ok(nclose(cranium.height, height, 1e-12));
    assert.equal(cranium.neck, -0.3);
    assert.ok(nclose(cranium.radius([0, 0, 1])!, breadth, 1e-12));
  }
});

test("a step entering the ear leaves it outward, and a step off the skin is clear", (): void => {
  const cranium: IHumanHairCranium = prepareHumanHairCranium(head(0.1, 0.1, 0.1));
  // Entering the ear's underside at (0.02, 0.03, 0.11), the ray from the centre
  // gains a tenth in eleven before it meets the outer face at z = 0.12.
  close(cranium.obstruct([0.02, 0, 0.11], [0.02, 0.05, 0.11]), [0.02, 0.03 * 12 / 11, 0.12]);
  close(cranium.obstruct([0.02, -0.05, 0.15], [0.02, -0.05, 0.05]), [0.02, -0.05, 0.1]);
  assert.equal(cranium.obstruct([0.02, -0.05, 0.1], [0.02, -0.05, 0.15]), null);
  assert.equal(cranium.obstruct([0.02, 0, 0.11], [0.02, 0.02, 0.11]), null);
});

test("a head without its neck joint or with an open wall is refused", (): void => {
  const skin: ISkin = head(0.1, 0.1, 0.1);
  assert.throws((): IHumanHairCranium => prepareHumanHairCranium({
    ...skin, restBones: skin.restBones.filter((bone: IAutoMovieResolvedBone): boolean => bone.bone !== "neck"),
  }), /requires neck/u);
  assert.throws((): IHumanHairCranium => prepareHumanHairCranium({
    ...skin, bodyMesh: { ...skin.bodyMesh, indices: skin.bodyMesh.indices!.slice(0, 6) },
  }), /closed head/u);
});
