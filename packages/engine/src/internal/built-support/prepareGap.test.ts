import type { IAutoMoviePropSupportFace } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ReadSupportGap } from "./ReadSupportGap";
import { prepareGap } from "./prepareGap";

const FACE = {} as IAutoMoviePropSupportFace;

void test("returns the prepared reader of a face", (): void => {
  const reader = ((): number => 0.25) as unknown as ReadSupportGap;
  assert.equal(prepareGap((): ReadSupportGap => reader, FACE), reader);
});

void test("defers a preparation failure until the reader is called", (): void => {
  const failure: Error = new Error("face cannot carry a guest");
  const reader: ReadSupportGap = prepareGap((): ReadSupportGap => {
    throw failure;
  }, FACE);
  assert.throws(() => (reader as unknown as () => number)(), (error: unknown): boolean => error === failure);
});
