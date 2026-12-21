import assert from "node:assert/strict";
import { test } from "vitest";

import { editNativeSections } from "./editNativeSections";

test("arm sections address each bone independently and preserve the measured sites", () => {
  const size = { depth: 42, breadth: 51 };
  const arm = { upperArm: size, elbow: size, forearm: size, wrist: size };
  const first = { bone: "forearm", fraction: 0.6, depth: 51, breadth: 62 };
  const finger = { bone: "index.middle", fraction: 0.6, depth: 14, breadth: 13 };
  const armSections = [first, finger];
  const next = editNativeSections({ arm }, { armSections });
  assert.deepEqual(next.armSections, armSections);
  assert.notEqual(next.armSections![0], first);
  assert.equal(next.arm, arm);
  for (const invalid of [
    [], [first, first], [{ ...first, fraction: NaN }], [{ ...first, fraction: 1 }],
    [{ ...finger, bone: "thumb.middle" }], [{ ...finger, depth: 0 }],
    [{ ...first, breadth: Infinity }], [{ ...first, height: 1 }],
  ]) assert.throws(() => editNativeSections({ arm }, { armSections: invalid }));
});
