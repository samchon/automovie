import assert from "node:assert/strict";
import { test } from "vitest";

import { listHumanAbductionFrames } from "./listHumanAbductionFrames";

test("shoulder captures separate rest from clinical angles without lifting the clavicle", () => {
  const frames = listHumanAbductionFrames();
  assert.deepEqual(frames[0]!.entry.joints, []);
  assert.deepEqual(frames.map((frame) => frame.entryIndex), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(
    frames.slice(1).map((frame) => frame.entry.joints),
    [10, 15, 45, 90, 135].map((abduction) => [
      { bone: "rightUpperArm", flexion: 0, abduction, twist: 0 },
    ]),
  );
});
