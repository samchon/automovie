import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMoviePlanarPoint, IAutoMovieViolationAppendSink } from "@automovie/interface";


import { appendRegionDefects } from "./appendRegionDefects";

const run = (region: IAutoMoviePlanarPoint[]): unknown[][] => {
  const pushed: unknown[][] = [];
  const collector = {
    push: (...args: unknown[]): void => void pushed.push(args.slice(0, 3)),
  } as unknown as IAutoMovieViolationAppendSink;
  appendRegionDefects(region, "$input.floor", "floor", collector);
  return pushed;
};

void test("accepts a simple region with area", (): void => {
  assert.deepEqual(run([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]), []);
});

void test("refuses a degenerate region as a range defect", (): void => {
  assert.deepEqual(run([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }]), [["range", "$input.floor", "floor needs non-negligible area"]]);
});

void test("judges area against the region's own size", (): void => {
  // A square of 10 micrometres has its shape; a sliver 1 km long and 0.1 nm wide has none.
  assert.deepEqual(run([{ x: 0, y: 0 }, { x: 1e-5, y: 0 }, { x: 1e-5, y: 1e-5 }, { x: 0, y: 1e-5 }]), []);
  assert.deepEqual(run([{ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 1000, y: 1e-10 }, { x: 0, y: 1e-10 }]), [["range", "$input.floor", "floor needs non-negligible area"]]);
});

void test("refuses a self-crossing region as a type defect", (): void => {
  assert.deepEqual(run([{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 2, y: 0 }, { x: 0, y: 3 }]), [["type", "$input.floor", "floor must not cross itself"]]);
});
