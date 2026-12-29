import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createContext } from "../motion-measuring/createContext";
import { prepareFrameReaders } from "../motion-measuring/prepareFrameReaders";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { drawWheel } from "../test/drawWheel";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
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

  test("accumulates slip across continuous cubic joins, flags unread contact motion, and proves exact speed read counts", (): void => {
    // 1. Continuous cubic join at t = 0.5 (same linear slide x(t) = t represented as two smooth cubics):
    // must produce ONE uninterrupted stretch [0, 1] with total distance = 1 m (not two 0.5 m rows).
    const single = playStated({
      end: 1,
      bodies: [
        { id: "deck", rig: GROUND_RIG, place: [0, 0, 0] },
        { id: "cart", rig: drawWheel({ kind: "box", radius: 0.5 }), place: [[0, 1], 0.5, 0] },
      ],
      statements: [{
        type: "relation",
        id: "slide",
        meet: "surfaces",
        during: spanOf(atMoment("start")),
        a: onBody("deck", "top"),
        b: onBody("cart", "tread"),
      }],
    });
    const splitMotion = {
      ...single.motion,
      curves: single.motion.curves.map((curve) => {
        if (curve.kind !== "place" || curve.times.length !== 2 || curve.coefficients[1] !== 1)
          return curve;
        // Split x(t) = t on [0, 1] into two C^infinity smooth pieces [0, 0.5] and [0.5, 1].
        return {
          ...curve,
          times: Float64Array.of(0, 0.5, 1),
          coefficients: Float64Array.of(
            0, 1, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0,
            0.5, 1, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0,
          ),
        };
      }),
    };
    const seconds = Array.from({ length: 9 }, (_, i) => i / 8);
    const oneRow = auditContactSamples({
      context: createContext(single, null),
      statement: single.numberOf("slide"),
      seconds,
      breaks: [],
    });
    const joinedRow = auditContactSamples({
      context: createContext({ ...single, motion: splitMotion }, null),
      statement: single.numberOf("slide"),
      seconds,
      breaks: [],
    });
    assert.equal(oneRow.length, 1);
    assert.equal(joinedRow.length, 1, `continuous cubic join must not reset stretch: ${JSON.stringify(joinedRow)}`);
    assert.ok(Math.abs(joinedRow[0]!.distance! - 1) < 1e-12, String(joinedRow[0]!.distance));
    assert.ok(Math.abs(joinedRow[0]!.distance! - oneRow[0]!.distance!) < 1e-12);

    // 2. Unread contact motion: marking the sliding body's root unread must report unavailable, never zero slip.
    const unreadMotion = {
      ...single.motion,
      unread: [{
        body: 1,
        interval: { start: 0, end: 1 },
        root: true,
        coordinates: new Int32Array(0),
      }],
    };
    const unreadRows = auditContactSamples({
      context: createContext({ ...single, motion: unreadMotion }, null),
      statement: single.numberOf("slide"),
      seconds,
      breaks: [],
    });
    assert.equal(unreadRows.length, 1);
    assert.ok(unreadRows[0]!.reason, `unread contact motion must return unavailable reason: ${JSON.stringify(unreadRows)}`);
    assert.equal(unreadRows[0]!.distance, undefined);

    // 3. Exact speed read counts: N+1 without breaks, N+2 with one grid break, N+3 with one off-grid break.
    const countSpeedReads = (n: number, breaks: readonly number[]): readonly (readonly [number, string])[] => {
      const calls: [number, string][] = [];
      const baseContext = createContext(single, null);
      const baseSelect = baseContext.selectBodies ?? prepareFrameReaders(single.motion, null);
      const ctx = {
        ...baseContext,
        selectBodies: (
          motion: Parameters<typeof baseSelect>[0],
          named: Parameters<typeof baseSelect>[1],
          roots: Parameters<typeof baseSelect>[2],
        ) => {
          const read = baseSelect(motion, named, roots);
          return (second: number, side: "left" | "right") => {
            calls.push([second, side]);
            return read(second, side);
          };
        },
      };
      const grid = Array.from({ length: n + 1 }, (_, i) => i / n);
      auditContactSamples({ context: ctx, statement: single.numberOf("slide"), seconds: grid, breaks });
      return calls;
    };
    assert.equal(countSpeedReads(8, []).length, 9, "8 intervals without breaks -> 9 reads (N+1)");
    assert.equal(countSpeedReads(16, []).length, 17, "16 intervals without breaks -> 17 reads (N+1)");
    assert.equal(countSpeedReads(8, [0.5]).length, 10, "8 intervals + 1 grid break -> 10 reads (N+2)");
    assert.equal(countSpeedReads(8, [0.3]).length, 11, "8 intervals + 1 off-grid break -> 11 reads (N+3)");
  });

  test("retains measurable contact stretches around a middle unread gap with inward cut sides and zero gap reads", (): void => {
    const played = playStated({
      end: 2,
      bodies: [
        { id: "deck", rig: GROUND_RIG, place: [0, 0, 0] },
        { id: "cart", rig: drawWheel({ kind: "box", radius: 0.5 }), place: [[0, 1], 0.5, 0] },
      ],
      statements: [{
        type: "relation",
        id: "slide",
        meet: "surfaces",
        during: spanOf(atMoment("start")),
        a: onBody("deck", "top"),
        b: onBody("cart", "tread"),
      }],
    });
    // Piecewise speed: v=1 on [0, 0.5], v=10 inside unread gap [0.5, 1.5], v=2 on [1.5, 2].
    const motion = {
      ...played.motion,
      curves: played.motion.curves.map((curve) => {
        if (curve.kind !== "place" || curve.times.length !== 2 || curve.coefficients[1] !== 1)
          return curve;
        return {
          ...curve,
          times: Float64Array.of(0, 0.5, 1.5, 2),
          coefficients: Float64Array.of(
            0, 1, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0,
            0.5, 10, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0,
            10.5, 2, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0,
          ),
        };
      }),
      unread: [{
        body: 1,
        interval: { start: 0.5, end: 1.5 },
        root: true,
        coordinates: new Int32Array(0),
      }],
    };
    const readAt: [number, string][] = [];
    const baseContext = createContext({ ...played, motion }, null);
    const baseSelect = baseContext.selectBodies ?? prepareFrameReaders(motion, null);
    const ctx = {
      ...baseContext,
      selectBodies: (
        m: Parameters<typeof baseSelect>[0],
        named: Parameters<typeof baseSelect>[1],
        roots: Parameters<typeof baseSelect>[2],
      ) => {
        const read = baseSelect(m, named, roots);
        return (second: number, side: "left" | "right") => {
          readAt.push([second, side]);
          return read(second, side);
        };
      },
    };
    const seconds = Array.from({ length: 17 }, (_, i) => i / 8);
    const rows = auditContactSamples({
      context: ctx,
      statement: played.numberOf("slide"),
      seconds,
      breaks: [],
    });
    assert.equal(rows.length, 3);
    assert.deepEqual(rows.map(({ start, end }) => [start, end]), [[0, 0.5], [0.5, 1.5], [1.5, 2]]);
    assert.equal(rows[0]!.reason, undefined);
    assert.ok(Math.abs(rows[0]!.distance! - 0.5) < 1e-12);
    assert.ok(Math.abs(rows[0]!.peakSpeed! - 1) < 1e-12);
    assert.ok(rows[1]!.reason && rows[1]!.distance === undefined);
    assert.equal(rows[2]!.reason, undefined);
    assert.ok(Math.abs(rows[2]!.distance! - 1) < 1e-12);
    assert.ok(Math.abs(rows[2]!.peakSpeed! - 2) < 1e-12);
    // Inward cut sides at gap borders and zero evaluations strictly inside (0.5, 1.5).
    assert.ok(readAt.every(([t]) => t <= 0.5 || t >= 1.5), `sampled inside unread gap: ${JSON.stringify(readAt)}`);
    assert.ok(readAt.some(([t, s]) => t === 0.5 && s === "left"));
    assert.ok(!readAt.some(([t, s]) => t === 0.5 && s === "right"));
    assert.ok(readAt.some(([t, s]) => t === 1.5 && s === "right"));
    assert.ok(!readAt.some(([t, s]) => t === 1.5 && s === "left"));
  });

  test("measures flat-patch material-point corner slip under pure yaw, translation, combined motion, reversed sides, and rotating carrier", (): void => {
    // Sole patch 0.10 m x 0.24 m (half-extents 0.05 x 0.12 -> corner radius r = 0.13 m)
    // driven by a yaw hinge around +Y so origin stays fixed while corners scrub in XZ.
    const halfX = 0.05;
    const halfZ = 0.12;
    const cornerRadius = Math.hypot(halfX, halfZ); // 0.13 m exact
    const soleRig: IAutoMovieRig = {
      type: "rig",
      id: "flat-sole",
      links: [
        { id: "mount", solids: [], mass: null },
        { id: "foot", solids: [], mass: null },
      ],
      joints: [
        {
          id: "yaw",
          parent: "mount",
          child: "foot",
          frame: TRIAL_ORIGIN,
          motion: {
            type: "axes",
            axes: [
              { id: "y", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 },
            ],
          },
        },
      ],
      sites: [
        {
          id: "sole",
          on: { type: "link", id: "foot", frame: TRIAL_ORIGIN },
          surface: {
            type: "patch",
            outline: [
              { x: -halfX, z: -halfZ },
              { x: halfX, z: -halfZ },
              { x: halfX, z: halfZ },
              { x: -halfX, z: halfZ },
            ],
          },
        },
      ],
    };
    const deckRig: IAutoMovieRig = {
      type: "rig",
      id: "spinning-deck",
      links: [
        { id: "base", solids: [], mass: null },
        { id: "plate", solids: [], mass: null },
      ],
      joints: [
        {
          id: "spin",
          parent: "base",
          child: "plate",
          frame: TRIAL_ORIGIN,
          motion: {
            type: "axes",
            axes: [
              { id: "y", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 },
            ],
          },
        },
      ],
      sites: [
        {
          id: "top",
          on: { type: "link", id: "plate", frame: TRIAL_ORIGIN },
          surface: {
            type: "patch",
            outline: [
              { x: -10, z: -10 },
              { x: 10, z: -10 },
              { x: 10, z: 10 },
              { x: -10, z: 10 },
            ],
          },
        },
      ],
    };
    const omegaDeg = 180 / Math.PI; // 1 rad/s exact
    const seconds = Array.from({ length: 17 }, (_, i) => i / 16);

    // 1. Pure yaw twist in place (origin speed = 0, corner speed = r * omega = 0.13 m/s),
    // checked in BOTH (floor, sole) and (sole, floor) argument orders so the smaller sole patch wins.
    for (const swapped of [false, true]) {
      const played = playStated({
        end: 1,
        bodies: [
          { id: "deck", rig: GROUND_RIG, fixed: true },
          { id: "foot", rig: soleRig, place: [0, 0, 0], values: { yaw: [0, omegaDeg] } },
        ],
        statements: [
          {
            type: "relation",
            id: "plant",
            meet: "surfaces",
            during: spanOf(atMoment("start")),
            a: swapped ? onBody("foot", "sole") : onBody("deck", "top"),
            b: swapped ? onBody("deck", "top") : onBody("foot", "sole"),
          },
        ],
      });
      const rows = auditContactSamples({
        context: createContext(played, null),
        statement: played.numberOf("plant"),
        seconds,
        breaks: [],
      });
      assert.equal(rows.length, 1);
      assert.equal(rows[0]!.reason, undefined);
      assert.ok(
        Math.abs(rows[0]!.peakSpeed! - cornerRadius) < 1e-12,
        `pure yaw corner speed (swapped=${swapped}): expected ${cornerRadius}, got ${rows[0]!.peakSpeed}`,
      );
      assert.ok(
        Math.abs(rows[0]!.distance! - cornerRadius) < 1e-12,
        `pure yaw distance (swapped=${swapped}): expected ${cornerRadius}, got ${rows[0]!.distance}`,
      );
    }

    // 2. Pure translation (yaw = 0, origin vx = 0.4 m/s) matches exact origin speed 0.4 m/s.
    const translated = playStated({
      end: 1,
      bodies: [
        { id: "deck", rig: GROUND_RIG, fixed: true },
        { id: "foot", rig: soleRig, place: [[0, 0.4], 0, 0] },
      ],
      statements: [
        {
          type: "relation",
          id: "slide",
          meet: "surfaces",
          during: spanOf(atMoment("start")),
          a: onBody("deck", "top"),
          b: onBody("foot", "sole"),
        },
      ],
    });
    const transRows = auditContactSamples({
      context: createContext(translated, null),
      statement: translated.numberOf("slide"),
      seconds,
      breaks: [],
    });
    assert.ok(Math.abs(transRows[0]!.peakSpeed! - 0.4) < 1e-12);
    assert.ok(Math.abs(transRows[0]!.distance! - 0.4) < 1e-12);

    // 3. Combined translation (vx = 0.4 m/s) + yaw (1 rad/s): at t = 0, corner (0.05, 0.12)
    // has v = (0.4 + 0.12, 0, -0.05) -> hypot(0.52, 0.05) > 0.4.
    const combined = playStated({
      end: 1,
      bodies: [
        { id: "deck", rig: GROUND_RIG, fixed: true },
        { id: "foot", rig: soleRig, place: [[0, 0.4], 0, 0], values: { yaw: [0, omegaDeg] } },
      ],
      statements: [
        {
          type: "relation",
          id: "combo",
          meet: "surfaces",
          during: spanOf(atMoment("start")),
          a: onBody("deck", "top"),
          b: onBody("foot", "sole"),
        },
      ],
    });
    const comboRows = auditContactSamples({
      context: createContext(combined, null),
      statement: combined.numberOf("combo"),
      seconds,
      breaks: [],
    });
    const expectedAtZero = Math.hypot(0.4 + halfZ, halfX);
    assert.ok(
      comboRows[0]!.peakSpeed! >= expectedAtZero - 1e-12,
      `combined corner speed must reach at least ${expectedAtZero}, got ${comboRows[0]!.peakSpeed}`,
    );

    // 4. Rotating carrier: sole riding a spinning deck at offset (0.8, 0, 0) with zero relative yaw
    // reports exact 0 slip; adding 1 rad/s relative yaw on the spinning deck reports exact 0.13 m/s.
    for (const [relYaw, expected] of [[0, 0], [omegaDeg, cornerRadius]] as const) {
      const riding = playStated({
        end: 1,
        bodies: [
          { id: "deck", rig: deckRig, fixed: true, values: { spin: [0, omegaDeg] } },
          {
            id: "foot",
            rig: soleRig,
            place: [0.8, 0, 0],
            by: { body: "deck", link: 1, relation: "ride" },
            values: { yaw: [0, relYaw] },
          },
        ],
        statements: [
          {
            type: "relation",
            id: "ride",
            meet: "surfaces",
            during: spanOf(atMoment("start")),
            a: onBody("deck", "top"),
            b: onBody("foot", "sole"),
          },
        ],
      });
      const rideRows = auditContactSamples({
        context: createContext(riding, null),
        statement: riding.numberOf("ride"),
        seconds,
        breaks: [],
      });
      assert.equal(rideRows.length, 1);
      assert.ok(
        Math.abs(rideRows[0]!.peakSpeed! - expected) < 1e-12,
        `rotating carrier relYaw=${relYaw}: expected ${expected}, got ${rideRows[0]!.peakSpeed}`,
      );
      assert.ok(
        Math.abs(rideRows[0]!.distance! - expected) < 1e-12,
        `rotating carrier distance relYaw=${relYaw}: expected ${expected}, got ${rideRows[0]!.distance}`,
      );
    }
  });
});
