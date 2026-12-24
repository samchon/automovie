import { nclose } from "@automovie/config";
import type { IAutoMovieTextureReference } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGltfTextureTransform } from "./IGltfTextureTransform";
import { mapGltfUvs } from "./mapGltfUvs";
import { readGltfUvMap } from "./readGltfUvMap";
import { splitGltfUvMap } from "./splitGltfUvMap";

function mapping(rotationDeg: number, x: number, y: number): IAutoMovieTextureReference.ITransform {
  return { offset: { x: 0.25, y: -0.5 }, rotationDeg, scale: { x, y } };
}

const SQUARE: number[] = [0, 0, 1, 0, 0, 1, 1, 1];

test.each([[0, -2, 3], [45, 2, 2], [45, 2, -2], [90, 2, 3], [-90, -2, 3], [180, 2, 3], [30, -1, -1]])(
  "the written transform turned by %d moves a square like the source",
  (rotationDeg: number, x: number, y: number): void => {
    const written: IGltfTextureTransform | null = splitGltfUvMap(readGltfUvMap(mapping(rotationDeg, x, y)));
    assert.ok(written);
    const angle: number = (rotationDeg * Math.PI) / 180;
    const turn: number = written.rotation ?? 0;
    for (let corner: number = 0; corner < 4; ++corner) {
      const u: number = SQUARE[2 * corner]!;
      const v: number = SQUARE[2 * corner + 1]!;
      // The source turns, scales and moves.
      const across: number = x * (Math.cos(angle) * u + Math.sin(angle) * v) + 0.25;
      const down: number = y * (-Math.sin(angle) * u + Math.cos(angle) * v) - 0.5;
      // The extension scales, turns and moves.
      const a: number = u * written.scale[0]!;
      const b: number = v * written.scale[1]!;
      assert.ok(nclose(Math.cos(turn) * a + Math.sin(turn) * b + written.offset[0]!, across, 1e-12));
      assert.ok(nclose(-Math.sin(turn) * a + Math.cos(turn) * b + written.offset[1]!, down, 1e-12));
    }
  },
);

test("a turn before an unequal scale, and a factor lost in binary32, have no written form", (): void => {
  assert.equal(splitGltfUvMap(readGltfUvMap(mapping(45, 2, 3))), null);
  assert.equal(splitGltfUvMap(readGltfUvMap(mapping(0, Number.MIN_VALUE, 1))), null);
  assert.equal(splitGltfUvMap(readGltfUvMap(mapping(0, Number.MAX_VALUE, 1))), null);
});

test("mapGltfUvs applies the map to each pair", (): void => {
  assert.deepEqual(
    [...mapGltfUvs(SQUARE, readGltfUvMap(mapping(90, 2, 3)))],
    [0.25, -0.5, 0.25, -3.5, 2.25, -0.5, 2.25, -3.5],
  );
});
