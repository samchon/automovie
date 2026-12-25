import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "./IPasses";
import { valueOrBefore } from "./valueOrBefore";

const fault = (segments: readonly (string | number)[]): IPasses.IFinding =>
  stagingFinding({
    kind: "missed",
    segments,
    value: null,
    expected: "",
    reason: "no way",
    fix: "",
  });

/** The value of an answer with the places at which its findings were told. */
const ask = (
  answer: Parameters<typeof valueOrBefore<string>>[2],
): readonly [string, readonly IPasses.IFinding["segments"][]] => {
  const told: IPasses.IFinding[] = [];
  const value: string = valueOrBefore(
    { tell: (finding) => told.push(finding) },
    ["bodies", 3],
    answer,
    "before",
  );
  return [value, told.map(({ segments }) => segments)];
};

describe("A pass that can fail", (): void => {
  test("its value counts, and nothing is told", (): void => {
    assert.deepEqual(ask({ success: true, value: "made" }), ["made", []]);
  });

  test("without a value the one before stays, and each finding has a place", (): void => {
    const errors: readonly IPasses.IFinding[] = [
      fault([]),
      fault(["statements", 1]),
    ];
    assert.deepEqual(ask({ success: false, value: null, errors }), [
      "before",
      [
        ["bodies", 3],
        ["statements", 1],
      ],
    ]);
  });
});
