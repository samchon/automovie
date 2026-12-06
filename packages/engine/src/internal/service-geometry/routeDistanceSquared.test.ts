import type { IAutoMovieServiceSegment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { routeDistanceSquared } from "./routeDistanceSquared";

const segment = (route: { x: number; y: number; z: number }[]): IAutoMovieServiceSegment => ({ route }) as IAutoMovieServiceSegment;
const BENT = segment([
  { x: 0, y: 0, z: 0 },
  { x: 4, y: 0, z: 0 },
  { x: 4, y: 4, z: 0 },
]);

void test("measures to the nearest span's closest interior point", (): void => {
  assert.equal(routeDistanceSquared(BENT, { x: 2, y: 3, z: 0 }), 4);
  assert.equal(routeDistanceSquared(BENT, { x: 2, y: -1, z: 2 }), 5);
});

void test("clamps to a span's end and reads a zero-length span as its point", (): void => {
  assert.equal(routeDistanceSquared(BENT, { x: -3, y: 4, z: 0 }), 25);
  assert.equal(routeDistanceSquared(segment([{ x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: 1 }]), { x: 1, y: 3, z: 1 }), 4);
});

void test("reads a route without spans as infinitely far", (): void => {
  assert.equal(routeDistanceSquared(segment([{ x: 0, y: 0, z: 0 }]), { x: 0, y: 0, z: 0 }), Number.POSITIVE_INFINITY);
});
