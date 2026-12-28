import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { walkMisses } from "./walkMisses";

describe("walkMisses", (): void => {
  test("visits spans left-to-right, threads before across accepted parts, and stops immediately on stop", (): void => {
    const visited: { start: number; end: number; before: number | null }[] = [];
    walkMisses<number>(
      [{ start: 0, end: 1 }, { start: 1, end: 2 }],
      -1,
      (start, end, before) => {
        visited.push({ start, end, before });
        return end;
      },
      (_part, { start, end }) => {
        if (start === 0 && end === 1) return "halve";
        if (start === 0.5 && end === 1) return "stop";
        return "go";
      },
    );
    assert.deepEqual(visited, [
      { start: 0, end: 1, before: -1 },
      { start: 0, end: 0.5, before: -1 },
      { start: 0.5, end: 1, before: 0.5 },
    ]);
  });

  test("handles deep halving iteratively without overflowing the call stack", (): void => {
    let steps = 0;
    walkMisses<number>(
      [{ start: 0, end: 1 }],
      null,
      (start, end) => {
        steps += 1;
        return end - start;
      },
      (_part, { start, end }) => {
        if (start === 0 && end > 0) return "halve";
        return "stop";
      },
    );
    assert.ok(steps > 1000, `expected deep binary subdivision to run > 1000 steps, got ${steps}`);
    assert.equal(steps, 1076);
  });

  test.each([0, 1023])("unwinds every sibling after reaching the smallest interval from 2^%i", (power) => {
    const edge = 2 ** power;
    const depth = power + 1074;
    let visits = 0;
    let accepted = 0;
    walkMisses<number>(
      [{ start: 0, end: edge }],
      0,
      (start, end, before) => {
        ++visits;
        assert.equal(before, start);
        assert.ok(start < end);
        if (start > 0) assert.equal(end, 2 * start);
        return end;
      },
      (part, { start, end }) => {
        assert.equal(part, end);
        if (start === 0 && end > Number.MIN_VALUE) return "halve";
        ++accepted;
        return "go";
      },
    );
    assert.equal(accepted, depth + 1);
    assert.equal(visits, 2 * depth + 1);
  });
});
