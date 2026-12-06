import type { IAutoMovieConstructionParallelAxis, IAutoMovieViewAxis } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { source } from "./source";

const DECLARATION: IAutoMovieConstructionParallelAxis = {
  type: "parallel",
  origin: {
    x: { knots: [{ site: "a", station: 0, value: 1 }, { site: "b", station: 1, value: 1 }] },
    y: { knots: [{ site: "a", station: 0, value: 2 }, { site: "b", station: 1, value: 2 }] },
    z: { knots: [{ site: "a", station: 0, value: 3 }, { site: "b", station: 1, value: 3 }] },
  },
  u: { x: 1, y: 0, z: 0 },
  v: { x: 0, y: 0, z: 1 },
};

void test("copies a parallel axis's retained declaration", (): void => {
  const axis = { at: () => null, parallel: DECLARATION } as unknown as IAutoMovieViewAxis.IAxis;
  const result: IAutoMovieConstructionParallelAxis | null = source(axis);
  assert.deepEqual(result, DECLARATION);
  assert.notEqual(result, DECLARATION);
});

void test("returns null for any other axis", (): void => {
  assert.equal(source({ at: () => null } as unknown as IAutoMovieViewAxis.IAxis), null);
});
