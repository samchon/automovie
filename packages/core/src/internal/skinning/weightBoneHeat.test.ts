import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { weightBoneHeat } from "./weightBoneHeat";

/** A closed regular octagonal prism along Y, one ring at each height. */
function prism(heights: readonly number[]): {
  vertices: IAutoMovieVector3[];
  triangles: number[];
} {
  const sides: number = 8;
  const vertices: IAutoMovieVector3[] = heights.flatMap((y) =>
    Array.from({ length: sides }, (_, j) => ({
      x: Math.cos((j * Math.PI) / 4),
      y,
      z: Math.sin((j * Math.PI) / 4),
    })),
  );
  const triangles: number[] = [];
  for (let s: number = 0; s + 1 < heights.length; ++s)
    for (let j: number = 0; j < sides; ++j) {
      const next: number = (j + 1) % sides;
      const [a, b] = [s * sides, (s + 1) * sides];
      triangles.push(a + j, b + j, a + next, a + next, b + j, b + next);
    }
  const top: number = (heights.length - 1) * sides;
  const [low, high] = [vertices.length, vertices.length + 1];
  vertices.push(
    { x: 0, y: heights[0]!, z: 0 },
    { x: 0, y: heights[heights.length - 1]!, z: 0 },
  );
  for (let j: number = 0; j < sides; ++j) {
    const next: number = (j + 1) % sides;
    triangles.push(low, j, next, high, top + next, top + j);
  }
  return { vertices, triangles };
}

const at = (y: number): IAutoMovieVector3 => ({ x: 0, y, z: 0 });

describe("weightBoneHeat", () => {
  const { vertices, triangles } = prism([-4, -3, -2, -1, 0, 1, 2, 3, 4]);

  test("gives the surface round one bone to it alone", () => {
    for (const [weight] of weightBoneHeat(
      vertices,
      triangles,
      [[at(-3.5), at(3.5)]],
      () => true,
    ))
      assert.ok(nclose(weight!, 1));
  });

  test("shares a joint by half and leaves each bar to its own bone", () => {
    const weights: number[][] = weightBoneHeat(
      vertices,
      triangles,
      [
        [at(-3.5), at(0)],
        [at(0), at(3.5)],
      ],
      () => true,
    );
    let before: number = 1;
    for (let s: number = 0; s < 9; ++s) {
      const ring: number[][] = weights.slice(8 * s, 8 * s + 8);
      for (const [low, high] of ring) assert.ok(nclose(low! + high!, 1));
      const mean: number = ring.reduce((sum, [low]) => sum + low! / 8, 0);
      const mirror: number[][] = weights.slice(8 * (8 - s), 8 * (8 - s) + 8);
      const other: number = mirror.reduce((sum, [, high]) => sum + high! / 8, 0);
      assert.ok(nclose(mean, other), "mirrored rings take mirrored weights");
      assert.ok(mean < before, "the first bone's hold falls along the tube");
      before = mean;
    }
    const joint: number =
      weights.slice(32, 40).reduce((sum, [low]) => sum + low!, 0) / 8;
    assert.ok(nclose(joint, 0.5));
    assert.ok(weights[0]![0]! > 0.95);
  });

  test("gives no heat through a wall and refuses a surface no bone warms", () => {
    const hidden: number[][] = weightBoneHeat(
      vertices,
      triangles,
      [
        [at(-3.5), at(0)],
        [at(0), at(3.5)],
      ],
      (_, point) => point.y < -0.5,
    );
    for (const [low, high] of hidden) {
      assert.ok(nclose(low!, 1));
      assert.ok(nclose(high!, 0));
    }
    assert.throws(() =>
      weightBoneHeat(vertices, triangles, [[at(-1), at(1)]], () => false),
    );
  });
});
