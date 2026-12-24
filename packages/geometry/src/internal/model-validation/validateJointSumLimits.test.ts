import type {
  IAutoMovieJointSumLimit,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { validateJointSumLimits } from "./validateJointSumLimits";

const LIMIT: IAutoMovieJointSumLimit = {
  of: [{ bone: "spine", axis: "twist", weight: 1 }],
  by: [{ bone: "chest", axis: "flexion", weight: 0.5 }],
  bounds: [
    { at: 0, min: -10, max: 10 },
    { at: 20, min: -5, max: 5 },
  ],
};

function paths(over: Partial<IAutoMovieJointSumLimit>): unknown[] {
  const output: unknown[] = [];
  validateJointSumLimits(
    { sumLimits: [{ ...LIMIT, ...over }] },
    "$s",
    {
      push: (_: unknown, path: unknown): void => void output.push(path),
    } as unknown as IAutoMovieViolationAppendSink,
  );
  return output;
}

describe("validateJointSumLimits", (): void => {
  test("admits a sum with rising bounds", (): void => {
    assert.deepEqual(paths({}), []);
  });

  test("reports each part that cannot be read", (): void => {
    const [term] = LIMIT.of;
    const [first, second] = LIMIT.bounds;
    assert.deepEqual(paths({ of: [] }), ["$s.sumLimits[0].of"]);
    assert.deepEqual(paths({ by: [{ ...term!, weight: 0 }] }), [
      "$s.sumLimits[0].by[0].weight",
    ]);
    assert.deepEqual(paths({ bounds: [] }), ["$s.sumLimits[0].bounds"]);
    assert.deepEqual(paths({ bounds: [{ at: 0, min: 1, max: -1 }] }), [
      "$s.sumLimits[0].bounds[0]",
    ]);
    assert.deepEqual(paths({ bounds: [second!, first!] }), [
      "$s.sumLimits[0].bounds[1].at",
    ]);
  });
});
