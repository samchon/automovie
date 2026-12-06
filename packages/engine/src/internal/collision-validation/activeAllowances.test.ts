import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSceneCollision } from "@automovie/interface";

import { activeAllowances } from "./activeAllowances";

const allowance = (
  patch: Partial<IAutoMovieSceneCollision.IAllowance>,
): IAutoMovieSceneCollision.IAllowance =>
  ({
    first: "b",
    second: "a",
    startSeconds: 1,
    endSeconds: 2,
    maxPenetration: 0.01,
    ...patch,
  }) as IAutoMovieSceneCollision.IAllowance;

describe("activeAllowances", (): void => {
  test("indexes an active window under its ordered pair", (): void => {
    const active = activeAllowances([allowance({})], 1);
    assert.equal(active.get("a")?.get("b"), 0.01);
    assert.equal(active.get("b"), undefined);
  });

  test("keeps the half-open window and the least depth of overlapping windows", (): void => {
    assert.equal(activeAllowances([allowance({})], 2).size, 0);
    assert.equal(activeAllowances([allowance({})], 0.5).size, 0);
    const both = activeAllowances(
      [allowance({ maxPenetration: 0.03 }), allowance({ first: "a", second: "b", maxPenetration: 0.02 })],
      1.5,
    );
    assert.equal(both.get("a")?.get("b"), 0.02);
  });

  test("never relaxes whole parts for a joint-scoped window", (): void => {
    assert.equal(activeAllowances([allowance({ firstJoints: ["knee"] })], 1.5).size, 0);
  });

  test("throws on a self pair, an empty window, a negative depth or empty joints", (): void => {
    for (const patch of [
      { second: "b" },
      { endSeconds: 1 },
      { maxPenetration: -1 },
      { secondJoints: [] },
    ])
      assert.throws(() => activeAllowances([allowance(patch)], 1.5), /Invalid named scene collision allowance/);
  });
});
