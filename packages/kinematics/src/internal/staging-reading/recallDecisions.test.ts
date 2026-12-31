import assert from "node:assert/strict";
import { test } from "vitest";

import { stateBodies } from "../test/stateBodies";
import { createBlockRig } from "../test/trial/createBlockRig";
import { recallDecisions } from "./recallDecisions";

test("recalling nested choices and passes reads each held address once", () => {
  const rig = createBlockRig({ id: "block", half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [] });
  const { staging } = stateBodies({ bodies: [{ rig }], statements: [] });
  for (const count of [16, 32]) {
    let visits = 0;
    const moments = Array.from({ length: count }, (_, i) => ({
      ...staging.moments[0]!,
      statement: {
        get path() { ++visits; return ["outer", String(i), "a/b", "stop"]; },
        passes: [2, i],
      },
    }));
    const decisions = recallDecisions({ ...staging, statements: [], moments });
    for (let i = 0; i < count; ++i) {
      const choice = { path: ["outer", String(i)], passes: [2] };
      assert.deepEqual(decisions.groups(choice, ["a", "a/b", "a/b"]), [1]);
      assert.equal(decisions.groups({ ...choice, passes: [1] }, ["a/b"]), null);
      assert.equal(decisions.ran(choice, false), i);
      assert.equal(decisions.ran(choice, true), Math.max(0, i - 1));
    }
    assert.equal(decisions.ran({ path: ["outer"], passes: [2] }, false), count - 1);
    assert.equal(visits, count);
  }
});
