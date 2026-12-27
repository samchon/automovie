import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanLipWeight } from "./IHumanLipWeight";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import { prepareHumanLipTexels } from "./prepareHumanLipTexels";
import { prepareHumanLipWeight } from "./prepareHumanLipWeight";

const OWNERS: readonly string[] = ["trunk", "lips", "mouth.sac"];

/** Lips from -20 to 20 mm across, 6 mm high on each side and 4 mm open at the corners. */
function reader(): IHumanLipWeight {
  const across: number[] = Array.from({ length: 41 }, (_, i): number => i - 20);
  const height = (z: number): number => 2 + 4 * Math.sqrt(1 - ((z / 20) * (z / 20)));
  const upper: AutoMovieVector3Tuple[] = across.map((z) => [100 - 0.02 * z * z, height(z), z]);
  const lower: AutoMovieVector3Tuple[] = across.map((z) => [100 - 0.02 * z * z, -height(z), z]);
  const skin = { owners: OWNERS, mouth: { upper: 1, lower: 1, vermilion: { upper, lower } } };
  return prepareHumanLipWeight(
    skin as unknown as IHumanSkinAppearanceSkin, [], [], Uint8Array.of(0, 0, 1),
  )!;
}

describe("the vermilion at a point", (): void => {
  const { weigh, owners }: IHumanLipWeight = reader();

  test("covers the lips alone and crosses its border without a jump", (): void => {
    assert.deepEqual([...owners], [0, 1, 0]);
    // Down the middle, and out through the open corner of the mouth, in 0.02 mm.
    const paths: readonly ((s: number) => AutoMovieVector3Tuple)[] = [
      (s) => [0.1, 0.004 + s, 0], (s) => [0.1, -0.004 - s, 0.003], (s) => [0.092, 0.0005, 0.018 + s],
    ];
    for (const path of paths) {
      let last: number = weigh(...path(0));
      assert.equal(last, 1);
      for (let i: number = 1; i <= 200; ++i) {
        const next: number = weigh(...path(i * 0.00002));
        assert.ok(next <= last && last - next < 0.06, `${i}: ${last} to ${next}`);
        last = next;
      }
      assert.equal(last, 0);
    }
    assert.ok(Math.abs(weigh(0.1, 0.006, 0) - 0.5) < 1e-9);
  });

  test("a skin that lies off the drawn line has the border at the same place", (): void => {
    for (const depth of [0.1, 0.099, 0.103])
      assert.ok(Math.abs(weigh(depth, 0.006, 0) - 0.5) < 1e-9);
  });
});

test("an image keeps the border straight across triangles larger than its blend", (): void => {
  const dry: IHumanLipWeight = reader();
  const lips: IHumanLipWeight = { ...dry, wet: new Float32Array(5) };
  // Two triangles of 8 mm over the upper border, and a third that no lip owns.
  const positions: number[] = [
    0.1, 0.002, -0.004, 0.1, 0.002, 0.004, 0.1, 0.01, -0.004, 0.1, 0.01, 0.004, 0.1, 0.02, 0,
  ];
  const corners: number[] = [0, 1, 2, 1, 3, 2, 2, 3, 4];
  const coordinates: number[] = [1, 1, 1, 1, 0].flatMap((owner): number[] => [owner, 0, 0]);
  const { triangles, weigh } = prepareHumanLipTexels(lips, positions, corners, coordinates);
  assert.deepEqual([...triangles], [1, 1, 1]);
  const at = (triangle: number, y: number, z: number): number => {
    const [a, b]: [number, number] = [(z + 0.004) / 0.008, (y - 0.002) / 0.008];
    return weigh(triangle, triangle === 0 ? [1 - a - b, a, b] : [1 - b, a + b - 1, 1 - a]);
  };
  for (const z of [-0.0035, -0.001, 0.0005, 0.0035])
    for (const y of [0.003, 0.0055, 0.0058, 0.006, 0.0065]) {
      const triangle: number = (z + 0.004) + (y - 0.002) <= 0.008 ? 0 : 1;
      assert.ok(Math.abs(at(triangle, y, z) - lips.weigh(0.1, y, z)) < 1e-9, `${y} ${z}`);
    }
  // No corner of the lips under a place leaves no vermilion there.
  const outside = prepareHumanLipTexels(lips, positions, [0, 1, 2], [0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual([...outside.triangles], [0]);
  // Half of the way to another owner's corner takes half of the share.
  const mixed = prepareHumanLipTexels(lips, positions, [0, 1, 2], [1, 0, 0, 2, 0, 0, 1, 0, 0]);
  assert.ok(Math.abs(mixed.weigh(0, [0.5, 0.5, 0]) - 0.5) < 1e-9);
  // A corner of the wet lip behind the rim takes its own part of the share.
  const parted = prepareHumanLipTexels(
    { ...dry, wet: Float32Array.of(0, 0.75, 0, 0, 0) }, positions, [0, 1, 2], [1, 0, 0, 2, 0, 0, 1, 0, 0],
  );
  assert.ok(Math.abs(parted.weigh(0, [0.5, 0.5, 0]) - 0.875) < 1e-9);
  const lining = prepareHumanLipTexels({ ...dry, wet: Float32Array.of(0, 0.25, 0, 0, 0) }, positions, [0, 1, 2], [2, 0, 0, 2, 0, 0, 2, 0, 0]);
  assert.deepEqual([...lining.triangles], [1]);
  // A gutter texel beyond the edge reads the place that continues the triangle.
  assert.ok(Math.abs(weigh(0, [0.6, -0.1, 0.5]) - lips.weigh(0.1, 0.006, -0.0048)) < 1e-9);
});
