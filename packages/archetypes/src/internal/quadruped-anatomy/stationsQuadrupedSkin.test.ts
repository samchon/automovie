import type { IAutoMovieVector3 } from "@automovie/interface";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IQuadrupedSkinBar } from "./IQuadrupedSkinBar";
import type { IQuadrupedSkinStation } from "./IQuadrupedSkinStation";
import { stationsQuadrupedSkin } from "./stationsQuadrupedSkin";

const a: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const b: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const c: IAutoMovieVector3 = { x: 0, y: 1, z: 0.5 };
const first: IQuadrupedSkinBar = { joint: 2, across: 0.4, along: 0.3 };
const second: IQuadrupedSkinBar = { joint: 4, across: 0.25, along: 0.5 };

test("the shorter bar limits the bend blend to 20 cm on each side", (): void => {
  const stations: ReturnType<typeof stationsQuadrupedSkin> = stationsQuadrupedSkin([a, b, c], [first, second]);
  assert.equal(stations.length, 7);
  const expected: readonly [number, number, number][] = [
    [0, 0, 0], [0.8, 0, 0], [0.9, 0, 0.25], [1, 0, 0.5],
    [1, 0.1, 0.75], [1, 0.2, 1], [1, 0.5, 1],
  ];
  for (const [index, { centre, influences }] of stations.entries()) {
    const [y, z, weight] = expected[index]!;
    assert.ok(nclose(centre.y, y) && nclose(centre.z, z));
    const weights: Map<number, number> = new Map(influences);
    assert.equal(weights.get(4) ?? 0, weight);
    assert.equal(weights.get(2) ?? 0, 1 - weight);
  }
  assert.ok(nclose(stations[3]!.across, 0.4) && nclose(stations[3]!.along, 0.5));
});

test("external attachments blend at the endpoints without extending the chain", (): void => {
  const stations: ReturnType<typeof stationsQuadrupedSkin> = stationsQuadrupedSkin([a, b], [first], 0, 7);
  assert.deepEqual(stations[0]!.influences, [[0, 0.5], [2, 0.5]]);
  assert.deepEqual(stations.at(-1)!.influences, [[2, 0.5], [7, 0.5]]);
  assert.ok(stations.every(({ centre }: IQuadrupedSkinStation): boolean => centre.y >= 0 && centre.y <= 1));
  assert.throws(() => stationsQuadrupedSkin([a], []), RangeError);
  assert.throws(() => stationsQuadrupedSkin([a], [first]), RangeError);
});
