import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { wound } from "./wound";

const RING: IAutoMovieVector3[] = [
  { x: 0, y: 2, z: 0 },
  { x: 1, y: 3, z: 0 },
  { x: 1, y: 4, z: 1 },
];

void test("flattens a ring to plan and winds it as asked", (): void => {
  const positive: IAutoMovieVector3[] = wound(RING, true);
  const negative: IAutoMovieVector3[] = wound(RING, false);
  assert.ok(positive.every((point: IAutoMovieVector3): boolean => point.y === 0));
  assert.deepEqual(negative, [...positive].reverse());
  assert.deepEqual(wound(positive, true), positive);
  assert.deepEqual(wound(negative, false), negative);
});
