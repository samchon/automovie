import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";
import { ROW_MISS } from "./ROW_MISS";
import { coneRows } from "./coneRows";

test.each([16, 32])("each hip shares its cone across both limits for %d people", (count): void => {
  let openings = 0;
  let rows = 0;
  let worst = 0;
  for (let i = 0; i < count; ++i) {
    for (const side of ["leftUpperLeg", "rightUpperLeg"] as const) {
      const hip = HUMAN_JOINT_LIMITS[side]!;
      const opened = hip.abductionFlexed!;
      const samples = coneRows({
        ...hip,
        abductionFlexed: {
          ...opened,
          get flexion() {
            ++openings;
            return opened.flexion;
          },
        },
      })!;
      rows += samples.length;
      assert.equal(samples[0]!.at, -30);
      assert.equal(samples.at(-1)!.at, 120);
      assert.ok(samples.some(({ at }) => at === 0));
      assert.ok(samples.some(({ at }) => at === 90));
      for (let k = 1; k < samples.length; ++k) {
        const a = samples[k - 1]!;
        const b = samples[k]!;
        assert.ok(a.at < b.at);
        for (const key of ["least", "most"] as const) {
          // On each opening interval the smaller of the cone and the
          // linear ceiling is concave. Maximize its gap from the chord.
          const miss = (t: number): number => {
            const angle = a.at + t * (b.at - a.at);
            const cap = key === "least" ? 30 : 45 + 15 * Math.min(1, Math.max(0, angle / 90));
            const cone = 360 / Math.PI * Math.acos(Math.min(1, Math.cos(Math.PI / 3) / Math.cos(angle * Math.PI / 360)));
            return Math.min(cap, cone) - Math.abs(a[key] + t * (b[key] - a[key]));
          };
          let low = 0;
          let high = 1;
          for (let step = 0; step < 52; ++step) {
            const part = (high - low) / 3;
            if (miss(low + part) < miss(high - part)) low += part;
            else high -= part;
          }
          worst = Math.max(worst, Math.abs(miss(0)), Math.abs(miss(1)), Math.abs(miss((low + high) / 2)));
        }
      }
    }
  }
  assert.ok(worst <= ROW_MISS && openings <= 2 * rows, JSON.stringify({ worst, openings, rows }));
});

test("the cone closes at both ends even when the given range goes further", () => {
  const hip = HUMAN_JOINT_LIMITS.leftUpperLeg!;
  const rows = coneRows({ ...hip, flexion: { min: -125, max: 125 } })!;
  for (const at of [-125, -120, 120, 125]) {
    const row = rows.find((sample) => sample.at === at);
    assert.ok(row && row.least === 0 && row.most === 0);
  }
  assert.equal(coneRows({ ...hip, abductionFlexed: null, swingDeg: null }), null);
  assert.deepEqual(coneRows({ ...hip, flexion: { min: 0, max: 0 } }), [{ at: 0, least: -30, most: 45 }]);
});
