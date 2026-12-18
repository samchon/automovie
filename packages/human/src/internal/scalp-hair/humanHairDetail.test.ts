import { nclose } from "@automovie/config";
import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { emitHumanHairCards } from "./emitHumanHairCards";
import { orderHumanHairGuides } from "./orderHumanHairGuides";
import { readHumanHairDetail } from "./readHumanHairDetail";
import { widenHumanHair } from "./widenHumanHair";

test("detail falls linearly between its two distances and holds outside them", (): void => {
  assert.deepEqual(readHumanHairDetail(0), { density: 1, width: 1 });
  assert.deepEqual(readHumanHairDetail(1), { density: 1, width: 1 });
  assert.deepEqual(readHumanHairDetail(3), { density: 0.75, width: 1.5 });
  assert.deepEqual(readHumanHairDetail(5), { density: 0.5, width: 2 });
  assert.deepEqual(readHumanHairDetail(Infinity), { density: 0.5, width: 2 });
  for (const distance of [-1, NaN])
    assert.throws((): unknown => readHumanHairDetail(distance), RangeError);
});

test("every leading share of the shuffled guides covers crown and hairline alike", (): void => {
  const count: number = 1601;
  const order: number[] = Array.from(orderHumanHairGuides(count));
  assert.deepEqual(Array.from(orderHumanHairGuides(count)), order);
  assert.deepEqual([...order].sort((a: number, b: number): number => a - b),
    Array.from({ length: count }, (_: unknown, i: number): number => i));
  function outer(guides: readonly number[]): number {
    return guides.filter((guide: number): boolean => guide >= count / 2).length / guides.length;
  }
  // Sites run from the crown outward. Drawn without replacement, half of the
  // guides hold an outer share with standard deviation 0.0125. Allow four.
  assert.ok(Math.abs(outer(order.slice(0, 800)) - 0.5) < 0.05);
  // Without the shuffle the same share leaves the whole outer half bare.
  assert.equal(outer(Array.from({ length: 800 }, (_: unknown, i: number): number => i)), 0);
});

test("widening doubles a card's width about a guide that does not move", (): void => {
  const points: number[] = [
    0.1, 0, 0, 0.104, -0.01, 0.002, 0.103, -0.02, 0.005,
    0, 0.1, 0, 0.01, 0.103, 0.001, 0.02, 0.1, 0.003, 0.03, 0.094, 0.004,
  ];
  const { positions, indices, uvs }: IAutoMovieMesh = emitHumanHairCards(
    {
      points: Float64Array.from(points), starts: Uint32Array.of(0, 3, 7),
      normals: Float64Array.of(1, 0, 0, 0, 1, 0),
    }, 0.018,
  );
  const delta: Float32Array = widenHumanHair({ positions, indices, uvs });
  assert.equal(delta.length, 2 * points.length);
  for (let i: number = 0; i < positions.length; ++i) {
    // A float32 displacement of millimetres rounds below a nanometre.
    const guide: number = points[3 * Math.floor(i / 6) + i % 3]!;
    assert.ok(nclose(delta[i]!, positions[i]! - guide, 1e-9));
  }
});
