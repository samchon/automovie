import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { householdCases } from "./householdCases";

/** A rejected row must not produce a performance or stop later selections. */
test("filters household actions and work before yielding the selected cases", (): void => {
  const visited: string[] = [];
  const cases: Iterable<IMotionCaptureCase> = householdCases(
    ["m-average"],
    (name: string): boolean => {
      visited.push(name);
      return name === "household-drop" || name === "household-plank";
    },
  );
  assert.equal(visited.length, 0);
  const selected: string[] = [];
  for (const capture of cases) {
    selected.push(capture.name);
    assert.equal(visited.at(-1), capture.name);
  }
  assert.deepEqual(selected, ["household-drop", "household-plank"]);
  assert.ok(visited.includes("household-wipe"));
  assert.ok(visited.includes("household-knit"));
  assert.equal(visited.length, new Set(visited).size);
});
