import type { IAutoMovieBuiltConnector } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sectionsBetween } from "./sectionsBetween";

const VARYING = {
  sections: [
    { at: 0, width: 1, clearHeight: 2 },
    { at: 0.5, width: 3, clearHeight: 2 },
    { at: 1, width: 1, clearHeight: 4 },
  ],
} as unknown as IAutoMovieBuiltConnector;

void test("lists both interpolated ends, then every station strictly between", (): void => {
  assert.deepEqual(sectionsBetween(VARYING, 0.25, 0.75), [
    { width: 2, clearHeight: 2 },
    { width: 2, clearHeight: 3 },
    { at: 0.5, width: 3, clearHeight: 2 },
  ]);
  assert.deepEqual(sectionsBetween(VARYING, 0, 0.5), [
    { width: 1, clearHeight: 2 },
    { width: 3, clearHeight: 2 },
  ]);
});

void test("reads an undeclared section as unbounded", (): void => {
  assert.deepEqual(sectionsBetween({} as IAutoMovieBuiltConnector, 0, 1), [
    { width: Infinity, clearHeight: Infinity },
    { width: Infinity, clearHeight: Infinity },
  ]);
});
