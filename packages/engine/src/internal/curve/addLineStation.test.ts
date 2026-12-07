import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { addLineStation } from "./addLineStation";

describe("addLineStation", () => {
  test("creates a line's set on first use and keeps distinct values", () => {
    const lines: Map<number, Set<number>> = new Map();
    addLineStation(lines, 2, 0.5);
    addLineStation(lines, 2, 0.25);
    addLineStation(lines, 2, 0.5);
    addLineStation(lines, 7, 1);
    assert.deepEqual([...lines.get(2)!], [0.5, 0.25]);
    assert.deepEqual([...lines.get(7)!], [1]);
  });
});
