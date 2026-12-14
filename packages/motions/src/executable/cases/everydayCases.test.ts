import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { everydayCases } from "./everydayCases";

/** A consumer can leave after one gesture without preparing the rest of the body. */
test("offers the first selected gesture before considering a second one", (): void => {
  const selected: string[] = [];
  const captures: Iterable<IMotionCaptureCase> = everydayCases(
    "gesture",
    ["m-average"],
    (name: string): boolean => {
      selected.push(name);
      return selected.length === 1;
    },
  );
  assert.deepEqual(selected, []);
  for (const capture of captures) {
    assert.deepEqual(selected, [capture.name]);
    return;
  }
  assert.fail("The selected gesture was lost");
});
