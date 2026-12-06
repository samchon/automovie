import type {
  IAutoMovieCompiledFormation,
  IAutoMovieFormationChunk,
  IAutoMovieFormationDesign,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compactFormationPasses } from "./compactFormationPasses";

const design = { count: 5 } as IAutoMovieFormationDesign;

// The pass reads only a chunk's index, start and count.
const chunk = (index: number, start: number, count: number): IAutoMovieFormationChunk =>
  ({ index, start, count }) as IAutoMovieFormationChunk;

function formation(over: Partial<IAutoMovieCompiledFormation>): IAutoMovieCompiledFormation {
  return {
    count: 5,
    anonymousCount: 4,
    heroes: [{}],
    chunks: [
      chunk(0, 0, 3),
      chunk(1, 3, 2),
    ],
    ...over,
  } as IAutoMovieCompiledFormation;
}

describe("compactFormationPasses", (): void => {
  test("passes contiguous, ordered chunks covering every member once", (): void => {
    assert.equal(compactFormationPasses(design, formation({})), true);
  });

  test("refuses a count that differs from the design or from anonymous plus heroes", (): void => {
    assert.equal(compactFormationPasses(design, formation({ count: 6 })), false);
    assert.equal(compactFormationPasses(design, formation({ anonymousCount: 3 })), false);
  });

  test("refuses a misindexed, gapped, empty or short chunk run", (): void => {
    assert.equal(compactFormationPasses(design, formation({ chunks: [chunk(1, 0, 5)] })), false);
    assert.equal(compactFormationPasses(design, formation({ chunks: [chunk(0, 0, 2), chunk(1, 3, 2)] })), false);
    assert.equal(compactFormationPasses(design, formation({ chunks: [chunk(0, 0, 0), chunk(1, 0, 5)] })), false);
    assert.equal(compactFormationPasses(design, formation({ chunks: [chunk(0, 0, 4)] })), false);
  });
});
