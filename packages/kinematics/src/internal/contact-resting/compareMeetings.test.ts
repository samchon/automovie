import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { compareMeetings } from "./compareMeetings";

type Law = compareMeetings.IStated["law"];

const stated = (statement: number, law: Law, rank?: number): compareMeetings.IStated => ({ statement, law, rank });

describe("Which of two meetings of the same solids counts", (): void => {
  const pass: Law = { type: "pass" };
  const solid: Law = { type: "solid" };
  const stick: Law = { type: "stick" };
  const clear: Law = { type: "clear" };

  /** Each case: the one that counts, and the one that gives way, which is stated after it where that would help it. */
  const cases: readonly (readonly [name: string, over: compareMeetings.IStated, under: compareMeetings.IStated])[] = [
    ["the later one of two without a rank, whatever it states", stated(1, pass), stated(0, clear)],
    ["a ranked one over a later one without a rank", stated(0, pass, 7), stated(1, clear)],
    ["the smaller rank over a later greater one", stated(0, pass, 1), stated(1, clear, 2)],
    ["a distance over a solid of one rank", stated(0, clear, 1), stated(1, solid, 1)],
    ["a distance over what holds together", stated(0, clear, 1), stated(1, stick, 1)],
    ["what holds together over what may not overlap", stated(0, stick, 1), stated(1, solid, 1)],
    ["a solid over a passage", stated(0, solid, 1), stated(1, pass, 1)],
    ["the greater of two distances", stated(0, { type: "clear", margin: 0.2 }, 1), stated(1, { type: "clear", margin: 0.1 }, 1)],
    ["the smaller of two depths", stated(0, { type: "solid", depth: 0.001 }, 1), stated(1, { type: "solid", depth: 0.01 }, 1)],
    ["the later of two that restrict alike", stated(1, solid, 1), stated(0, solid, 1)],
  ];

  for (const [name, over, under] of cases)
    test(`is ${name}`, (): void => {
      assert.ok(compareMeetings(over, under) > 0);
      assert.ok(compareMeetings(under, over) < 0);
    });
});
