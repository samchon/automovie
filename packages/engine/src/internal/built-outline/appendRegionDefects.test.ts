import type { IAutoMoviePlanarPoint, IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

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

void test("refuses a self-crossing region as a type defect", (): void => {
  assert.deepEqual(run([{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 2, y: 0 }, { x: 0, y: 3 }]), [["type", "$input.floor", "floor must not cross itself"]]);
});
