import assert from "node:assert/strict";
import { test } from "vitest";

import { createCachedModelHarness } from "../test/model/createCachedModelHarness";
import { widgetModel } from "../test/model/widgetModel";

test("a finite lift returns to the first level only when its table requires it", () => {
  const { view } = createCachedModelHarness();
  const lift = (end: number, closed?: true) => widgetModel({
    joints: [
      { id: "rack", kind: "slider", at: { part: null }, carries: [], travel: 1 },
      { id: "platform", kind: "slider", at: { part: null }, carries: ["shape"], travel: 0.5 },
    ],
    rig: {
      couplings: [{
        id: "lift", type: "table", leader: { of: "rack" }, follower: { of: "platform" },
        ...(closed && { closed }),
        rows: [{ leader: 0, follower: 0 }, { leader: 0.5, follower: 0.5 }, { leader: 1, follower: end }],
      }],
    },
  });
  for (const [end, closed] of [[0, true], [0.25, undefined]] as const) {
    const result = view.compile(lift(end, closed));
    assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
    const reader = view.prepare(result.value, { tables: ["state"], sites: [] });
    assert.ok(reader.success);
    const readLift = (rack: number) => reader.value.read({ type: "state", state: { rack: [rack] } });
    for (const [rack, expected] of [[1, end], [0.5, 0.5], [0, 0]] as const) {
      const pose: ReturnType<typeof readLift> = readLift(rack);
      assert.ok(pose.success);
      assert.deepEqual(pose.value.state.platform, [expected]);
    }
  }
  const failed = view.compile(lift(0.25, true));
  assert.ok(!failed.success);
  assert.deepEqual(failed.errors.map(({ kind, segments, value }) => [kind, segments, value]), [
    ["range", ["rig", "couplings", 0, "rows", 2, "follower"], 0.25],
  ]);
});
