import type { IAutoMovieDependencyError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { reachDependencySlots } from "./reachDependencySlots";

test("closed intervals need no adjacency reads and a changed endpoint restores traversal", (): void => {
  // Each result after the first requires its immediate predecessor.
  let reads: number = 0;
  let reversals: number = 0;
  const inputs: number[][] = [[], [0], [1], [2], [3]];
  Object.defineProperty(inputs, 1, {
    get(): number[] { ++reads; return [0]; },
  });
  function reverse(): number[][] {
    ++reversals;
    return [[1], [2], [3], [4], []];
  }
  const roots: number[] = [0, 1, 2];
  const changes: number[] = [2, 3, 4];
  const first: ReturnType<typeof reachDependencySlots> =
    reachDependencySlots(roots, "roots", inputs, undefined);
  assert.ok(first.success);
  assert.deepEqual(first.value, [0, 1, 2]);
  assert.notEqual(first.value, roots);
  assert.deepEqual(reachDependencySlots(changes, "changed", inputs, undefined, reverse).value, [2, 3, 4]);
  assert.equal(reads, 0);
  assert.equal(reversals, 0);

  roots[2] = 3;
  changes[2] = 1;
  assert.deepEqual(reachDependencySlots(roots, "roots", inputs, undefined).value, [0, 1, 2, 3]);
  assert.deepEqual(reachDependencySlots(changes, "changed", inputs, undefined, reverse).value, [1, 2, 3, 4]);
  assert.equal(reads, 1);
  assert.equal(reversals, 1);

  const invalid: number[] = [2, 3, 4, -1];
  Object.defineProperty(invalid, 2, {
    get(): never { throw new Error("a query accessor ran"); },
  });
  const refused: ReturnType<typeof reachDependencySlots> =
    reachDependencySlots(invalid, "changed", inputs, undefined, reverse);
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map((error: IAutoMovieDependencyError): string => error.path),
    ["$input.changed[2]", "$input.changed[3]"]);
  assert.equal(reversals, 1);
});

test("a saturated diamond stops at its last new slot and publishes a fresh ranked order", (): void => {
  // Slot 2 feeds both arms. Slot 0 names both arms, the source and a repeated arm.
  const inputs: number[][] = [[1, 2, 3, 1], [2], [], [2]];
  const rank: Uint32Array = new Uint32Array([3, 1, 0, 2]);
  let redundant: number = 0;
  Object.defineProperty(inputs[0]!, 3, {
    get(): number { ++redundant; return 1; },
  });
  const first: ReturnType<typeof reachDependencySlots> = reachDependencySlots([0], "roots", inputs, rank);
  assert.ok(first.success);
  assert.deepEqual(first.value, [2, 1, 3, 0]);
  assert.equal(redundant, 0);
  Object.assign(first.value, { 0: 99 });
  const complete: ReturnType<typeof reachDependencySlots> = reachDependencySlots(
    [0, 1, 2, 3], "changed", inputs, rank,
    (): never => { throw new Error("a complete request prepared the reverse index"); },
  );
  assert.deepEqual(complete.value, [2, 1, 3, 0]);
  // An exact-length list with one repeated arm still omits the sink.
  assert.deepEqual(reachDependencySlots([1, 2, 3, 1], "roots", inputs, rank).value, [2, 1, 3]);
  assert.deepEqual(reachDependencySlots([1, 2], "roots", inputs, rank).value, [2, 1]);
  assert.equal(redundant, 0);
});
