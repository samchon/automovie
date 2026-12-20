import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRootSearch } from "@automovie/interface";

import { bracketedRootSearch } from "./bracketedRootSearch";

describe("bracketedRootSearch", () => {
  const square = (x: number): number => x * x - 2;

  test("refuses at the first interior sample without a reading, after the two ends", () => {
    const visited: number[] = [];
    const evaluation = bracketedRootSearch((x: number): number | null => (visited.push(x), x !== 0 && x !== 2 ? null : square(x)), 0, 2, 1e-12);
    assert.ok(!evaluation.success);
    assert.deepEqual(evaluation.value, { type: "evaluation", at: 1 });
    assert.deepEqual(visited, [0, 2, 1]);
  });

  test("reports the exact surviving bracket after a one-step limit", () => {
    const limited = bracketedRootSearch(square, 2, 0, 1e-12, 1);
    assert.ok(!limited.success);
    assert.deepEqual(limited.value, { type: "limit", at: 1, low: 1, high: 2 });
  });

  test("refuses at the first argument without a reading", () => {
    const unread = bracketedRootSearch((x: number): number | null => (x === 0 ? null : x - 1), 0, 2, 1e-9);
    assert.ok(!unread.success);
    assert.deepEqual(unread.value, { type: "evaluation", at: 0 });
    assert.deepEqual(unread.errors.map(({ path, value }) => [path, value]), [["$input.f", 0]]);
    const found: IAutoMovieRootSearch = bracketedRootSearch(
      (x: number): number | null => (x > 0 && x < 2 ? null : x - 1.5),
      0,
      2,
      1e-9,
    );
    assert.equal(found.success, false);
    assert.ok(!found.success && typeof found.value !== "number" && found.value.type === "evaluation" && found.value.at > 0 && found.value.at < 2);
  });

  test("reports the last argument and the remaining bracket when the limit runs out", () => {
    const found: IAutoMovieRootSearch = bracketedRootSearch(
      (x: number): number => Math.cbrt(x - 0.3),
      0,
      1,
      1e-15,
      2,
    );
    assert.ok(!found.success && typeof found.value !== "number" && found.value.type === "limit");
    const { low, high, at } = found.value;
    // The cube root's zero, 0.3, stays inside the reported bracket.
    assert.ok(low < 0.3 && 0.3 < high, `${low} ${high}`);
    assert.ok(at >= low && at <= high);
  });

  test("succeeds within the tolerance of the root", () => {
    const found: IAutoMovieRootSearch = bracketedRootSearch(
      (x: number): number => Math.cos(x),
      0,
      3,
      1e-13,
    );
    assert.ok(found.success && typeof found.value === "number" && Math.abs(found.value - Math.PI / 2) <= 1e-13);
  });
});
