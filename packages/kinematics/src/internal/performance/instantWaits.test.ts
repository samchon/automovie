import assert from "node:assert/strict";
import { test } from "vitest";

import { instantWaits } from "./instantWaits";

test("a cue, a pin and a phase that lasts until an instant are found wherever they are declared", () => {
  const against = { performer: "b", action: "catch" };
  const cue = { type: "instant", performer: "b", anchor: "catch", name: "caught", offset: 0.25 };
  assert.deepEqual(instantWaits("cheer", [
    { ...cue },
    [{ name: "peak", at: { ...cue, name: null } }],
    [{ binding: { timing: { phases: [
      { name: "watch", length: { type: "longest", of: [0.5, { type: "until", against, event: "contact" }] } },
      { name: "turn", length: { type: "until", against } },
    ] } } }],
  ]), [
    { waiter: "cheer", ...against, name: "caught" },
    { waiter: "cheer", ...against, name: null },
    { waiter: "cheer", ...against, name: "contact" },
    { waiter: "cheer", ...against, name: null },
  ]);
  // Naming the action alone takes no instant of it.
  assert.deepEqual(instantWaits("cheer", [2.5, null, { type: "join", after: [against] }, { type: "strike", against }]), []);
});
