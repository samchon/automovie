import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IViolationAppendRangeSink } from "../validation-diagnostics/IViolationAppendRangeSink";

import { validateSkinInfluences } from "./validateSkinInfluences";

/** Whether one vertex whose first weights are these is admitted. */
function admits(weights: readonly number[], slots: number): boolean {
  let faults: number = 0;
  const sink = { push: (): void => void ++faults, range: (): void => undefined };
  const row: number[] = Array.from({ length: slots }, (_: unknown, slot: number): number => weights[slot] ?? 0);
  validateSkinInfluences({ boneIndices: row.map((): number => 0), weights: row }, 1, 1, "$", sink as unknown as IViolationAppendRangeSink, slots);
  return faults === 0;
}

describe("validateSkinInfluences", () => {
  it("reports only failing weight lanes in order before vertex sums", () => {
    const paths: string[] = [];
    const sink: IViolationAppendRangeSink = {
      range(path): void { paths.push(path); },
      push(_, path): void { paths.push(path); },
    };
    validateSkinInfluences({
      boneIndices: [0, 0, 0, 0, 0, 0, 0, 0],
      weights: [0, 1, 0, 0, 1.1, 0, -0.2, 0],
    }, 1, 2, "$", sink);
    assert.deepEqual(paths, ["$.weights[4]", "$.weights[6]", "$.weights[4]"]);
  });

  it("allows each stored weight the rounding of its storage and an empty slot none", () => {
    assert.ok(admits([1 - 1.9e-7], 4));
    assert.ok(!admits([1 - 2.1e-7], 4));
    assert.ok(admits([0.5, 0.5 - 3.9e-7], 4));
    assert.ok(!admits([0.5, 0.5 - 4.1e-7], 8));
    assert.ok(admits([0.125, 0.125, 0.125, 0.125, 0.125, 0.125, 0.125, 0.125 - 1.5e-6], 8));
  });

  it("admits equal shares stored in single precision", () => {
    for (let count: number = 1; count <= 8; ++count)
      assert.ok(admits(Array.from({ length: count }, (): number => Math.fround(1 / count)), 8), `${count}`);
  });
});
