import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createContext } from "../motion-measuring/createContext";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { drawWheel } from "../test/drawWheel";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { wishFrame } from "../test/wishFrame";
import { auditContactSamples } from "./auditContactSamples";

describe("auditContactSamples material slip path", (): void => {
  test.each([8, 16])("follows material speed across pure rolling, sliding, moving deck and spinning rim rub over %i intervals", (size): void => {
    const seconds = Array.from({ length: size + 1 }, (_, i) => i / size);
    for (const [label, kind, base, travel, turn, expected] of [
      ["pure rolling cylinder", "cylinder", 0, 1, -360 / Math.PI, 0],
      ["sliding box on still deck", "box", 0, 1, 0, 1],
      ["box moving with deck", "box", 1, 1, 0, 0],
      ["spinning rim rub in place", "cylinder", 0, 0, -360 / Math.PI, 1],
    ] as const) {
      const played = playStated({
        end: 1,
        instants: { release: 0.25, middle: 0.5, return: 0.75 },
        bodies: [
          { id: "deck", rig: GROUND_RIG, place: [[0, base], 0, 0] },
          {
            id: "cart",
            rig: drawWheel({ kind, radius: 0.5 }),
            place: [[0, travel], 0.5, 0],
            values: { hub: [0, turn] },
          },
        ],
        statements: [
          {
            type: "relation",
            id: "early",
            meet: "surfaces",
            during: spanOf(atMoment("start"), atMoment("release")),
            a: onBody("deck", "top"),
            b: onBody("cart", "tread"),
          },
          wishFrame({
            id: "track",
            of: onBody("deck", "top"),
            when: { type: "moment", at: atMoment("middle") },
            hold: { x: base / 2 },
          }),
          {
            type: "relation",
            id: "late",
            meet: "surfaces",
            during: spanOf(atMoment("return")),
            a: onBody("deck", "top"),
            b: onBody("cart", "tread"),
          },
        ],
      });
      const context = createContext(played, null);
      const audit = (statement: number) => auditContactSamples({ context, statement, seconds, breaks: [0.125, 0.5] });
      const rows = [...audit(played.numberOf("early")), ...audit(played.numberOf("late"))];
      assert.deepEqual(rows.map(({ start, end }) => [start, end]), [[0, 0.125], [0.125, 0.25], [0.75, 1]]);
      for (const row of rows) {
        assert.equal(row.reason, undefined, label);
        assert.ok(Math.abs(row.peakSpeed! - expected) < 1e-12, `${label}: ${JSON.stringify(row)}`);
        assert.ok(Math.abs(row.distance! - (row.end - row.start) * expected) < 1e-12, label);
      }
      assert.ok(audit(-1)[0]?.reason);
      assert.ok(auditContactSamples({ context, statement: played.numberOf("early"), seconds: [0, Infinity], breaks: [] })[0]?.reason);
      assert.ok(auditContactSamples({ context, statement: played.numberOf("early"), seconds: [0.5, 0.25], breaks: [] })[0]?.reason);
    }
  });

  test("bounds live material-slip sample work linearly across 8 and 16 intervals with positive control", (): void => {
    const measure = (size: number, extraBreak: readonly number[]): {
      readonly curveReads: number;
      readonly sampleReads: number;
      readonly rows: readonly auditContactSamples.IRow[];
    } => {
      const played = playStated({
        end: 1,
        bodies: [
          { id: "deck", rig: GROUND_RIG, place: [0, 0, 0] },
          {
            id: "cart",
            rig: drawWheel({ kind: "cylinder", radius: 0.5 }),
            place: [[0, 1], 0.5, 0],
            values: { hub: [0, -360 / Math.PI] },
          },
        ],
        statements: [
          {
            type: "relation",
            id: "roll",
            meet: "surfaces",
            during: spanOf(atMoment("start")),
            a: onBody("deck", "top"),
            b: onBody("cart", "tread"),
          },
        ],
      });
      let curveReads = 0;
      const trackedMotion = {
        ...played.motion,
        curves: played.motion.curves.map((curve) => ({
          ...curve,
          get coefficients() {
            ++curveReads;
            return curve.coefficients;
          },
        })),
      };
      const context = createContext({ ...played, motion: trackedMotion }, null);
      let sampleReads = 0;
      const seconds: number[] = new Array(size + 1);
      for (let i = 0; i <= size; ++i) {
        const t = i / size;
        Object.defineProperty(seconds, i, {
          enumerable: true,
          get() {
            ++sampleReads;
            return t;
          },
        });
      }
      const rows = auditContactSamples({
        context,
        statement: played.numberOf("roll"),
        seconds,
        breaks: extraBreak,
      });
      return { curveReads, sampleReads, rows };
    };

    const small = measure(8, []);
    const large = measure(16, []);
    assert.equal(small.rows.length, 1);
    assert.equal(large.rows.length, 1);
    assert.ok(Math.abs(small.rows[0]!.peakSpeed!) < 1e-12);
    assert.ok(Math.abs(large.rows[0]!.peakSpeed!) < 1e-12);
    // Curve buffer reads stay O(1) while sample grid reads scale strictly linearly with interval count.
    assert.ok(small.curveReads > 0, "counter must observe real curve setup reads");
    assert.equal(large.curveReads, small.curveReads, "curve setup must not grow with sample density");
    assert.ok(large.sampleReads > small.sampleReads, "positive control: 16 intervals must read more samples than 8");
    assert.ok(large.sampleReads <= 2 * small.sampleReads, `expected linear sample scaling, got ${small.sampleReads} -> ${large.sampleReads}`);

    // Positive control: adding an interior handover break splits the audit into two contiguous rows.
    const split = measure(8, [0.5]);
    assert.deepEqual(split.rows.map(({ start, end }) => [start, end]), [[0, 0.5], [0.5, 1]]);
    assert.ok(split.sampleReads >= small.sampleReads, "interior break evaluates all grid samples across the cut");
  });
});
