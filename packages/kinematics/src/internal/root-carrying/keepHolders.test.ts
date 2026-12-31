import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { frameMotion } from "../frame-moving/frameMotion";
import { linkFrame } from "../staging-reporting/linkFrame";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { keepHolders } from "./keepHolders";
import { layBase } from "./layBase";

test("a root keeps its later offset from a frame held at an earlier moment", () => {
  const rig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const where = (x: number) => ({ ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } });
  const kept = { type: "kept" as const, at: atMoment("join") };
  withTimed({
    ...TRIAL_SETTING, id: "rest", end: atMoment("end"),
    bodies: [placeBody("pad", rig, { place: where(1) }), placeBody("tool", rig, { place: where(4) })],
    statements: [
      momentAt("begin", 0), momentAt("move", 0.5), momentAt("join", 1), momentAt("end", 2),
      { type: "relation", id: "movePad", meet: "frames", during: spanOf(atMoment("move")),
        a: { type: "world" }, b: onBody("pad"), lead: 1, hold: { x: { type: "held", value: 3 } } },
      { type: "relation", id: "rest", meet: "frames", during: spanOf(atMoment("join")),
        a: offsetFrom({ type: "held", frame: onBody("pad"), at: atMoment("begin") }, { x: 0.5, y: 0, z: 0 }),
        b: onBody("tool"), lead: 1, hold: { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept } },
    ],
  }, (timed) => {
    const base = layBase(timed);
    assert.ok(base.success, base.success ? "" : JSON.stringify(base.errors));
    const found = frameMotion(timed, base.value.pieces, [linkFrame(0, 0), linkFrame(1, 0)], 1.5, "left");
    assert.ok(found.success);
    assert.deepEqual(found.value.map(({ at }) => at.position.x), [3, 4]);
  });
});

test.each([true, false])("a partial grip at birth respects a stated start while a complete carrying relation places the body, tool first %s", (first) => {
  const half = { x: 0.02, y: 0.02, z: 0.02 };
  const tool = createBlockRig({ id: "tool", half, mass: 1, sites: [] });
  const hand = createBlockRig({ id: "hand", half, mass: null, sites: [] });
  const at = (y: number) => ({ ...TRIAL_ORIGIN, position: { x: 0, y, z: 0 } });
  for (const partial of [true, false])
    for (const start of ["world", "relative", "absent"])
      withTimed({
        ...TRIAL_SETTING,
        id: "grasp",
        end: atMoment("end"),
        bodies: [
          start === "absent"
            ? { id: "tool", rig: tool }
            : placeBody("tool", tool, start === "relative"
              ? { in: onBody("hand"), place: at(-0.5) }
              : { place: at(0.25) }),
          placeBody("hand", hand, { place: at(1) }, true),
        ],
        statements: [
          momentAt("begin", 0), momentAt("end", 1),
          {
            type: "relation", id: "grips", meet: "frames",
            during: spanOf(atMoment("begin")),
            a: onBody(first ? "tool" : "hand"), b: onBody(first ? "hand" : "tool"), lead: first ? 0 : 1,
            ...(partial ? { hold: { turnX: { type: "bounded" as const, least: -15, most: 15 } } } : {}),
          },
        ],
      }, (timed) => {
        const base = layBase(timed);
        assert.ok(base.success, JSON.stringify(base));
        if (start === "absent" || !partial) {
          const initial = frameMotion(timed, base.value.pieces, [linkFrame(0, 0)], 0, "right");
          assert.ok(initial.success);
          assert.equal(initial.value[0]!.at.position.y, 1);
        }
        // A subsequent pose correction puts the tool at the hand.
        const pieces = base.value.pieces.map((piece) => {
          if (piece.body !== 0) return piece;
          assert.notEqual(piece.holder, -1);
          return { ...piece, place: standCurve("place", [0, 0, 0], piece.interval) };
        });
        const kept = keepHolders(timed, pieces, []);
        assert.ok(kept.success, JSON.stringify(kept));
        const wanted = !partial || start === "absent" ? 1 : start === "relative" ? 0.5 : 0.25;
        for (const side of ["left", "right"] as const) {
          const pose: ReturnType<typeof frameMotion> = frameMotion(
            timed, kept.value.pieces, [linkFrame(0, 0), linkFrame(1, 0)], 0, side,
          );
          assert.ok(pose.success, JSON.stringify(pose));
          assert.ok(Math.abs(pose.value[0]!.at.position.y - wanted) <= Number.EPSILON);
          assert.ok(Math.abs(pose.value[1]!.at.position.y - 1) <= Number.EPSILON);
        }
      });
});

test.each([true, false])("an initial partial grip places the offset frames together in either order, tool first %s", (first) => {
  const half = { x: 0.02, y: 0.02, z: 0.02 };
  const hand = createBlockRig({ id: "hand", half, mass: null, sites: [] });
  const tool = createBlockRig({ id: "tool", half, mass: 1, sites: [] });
  const grip = offsetFrom(onBody("tool"), { x: 0.25, y: 0, z: 0 });
  const palm = offsetFrom(onBody("hand"), { x: 0, y: 0.125, z: 0 }, { x: 0, y: 0, z: 1, w: 0 });
  withTimed({
    ...TRIAL_SETTING, id: "pin", end: atMoment("end"),
    bodies: [
      placeBody("hand", hand, { place: { ...TRIAL_ORIGIN, position: { x: 1, y: 2, z: 3 } } }, true),
      { id: "tool", rig: tool },
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      {
        type: "relation", id: "hold", meet: "frames", during: spanOf(atMoment("begin")),
        a: first ? grip : palm, b: first ? palm : grip, lead: first ? 0 : 1,
        hold: { turnX: { type: "bounded", least: -10, most: 20 }, turnZ: { type: "open" } },
      },
    ],
  }, (timed) => {
    const base = layBase(timed);
    assert.ok(base.success);
    const held = base.value.pieces.find((one) => one.body === 1)!;
    assert.notEqual(held.holder, -1);
    for (const side of ["left", "right"] as const) {
      const root: ReturnType<typeof frameMotion> = frameMotion(
        timed, base.value.pieces, [linkFrame(1, 0)], 0, side,
      );
      assert.ok(root.success);
      assert.deepEqual(root.value[0]!.at.position, { x: 1.25, y: 2.125, z: 3 });
      assert.equal(Math.abs(root.value[0]!.at.rotation.z), 1);
    }
  });
});

test.each([0, 0.1, 0.2])("a catch runs out the incoming speed over %s seconds inside the hold", (over) => {
  const rig = createBlockRig({ id: "box", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, sites: [] });
  for (const partial of [true, false]) {
    withTimed({
      ...TRIAL_SETTING, id: "catch", end: atMoment("end"),
      bodies: [
        placeBody("hand", rig, { place: TRIAL_ORIGIN }, true),
        placeBody("object", rig, { place: TRIAL_ORIGIN }),
      ],
      statements: [
        momentAt("begin", 0), momentAt("catch", 1), momentAt("end", 1.5),
        { type: "relation", id: "hold", meet: "frames", lead: 1,
          during: spanOf(atMoment("catch")), begin: { over },
          a: onBody("hand"), b: onBody("object"),
          ...(partial ? { hold: { turnY: { type: "open" as const } } } : {}),
        },
      ],
    }, (timed) => {
      const base = layBase(timed);
      assert.ok(base.success);
      const pieces = base.value.pieces.map((one) => {
        if (one.body !== 1 || one.interval.end !== 1) return one;
        const place = standCurve("place", [0, 0, 0], one.interval);
        place.coefficients[5] = 2;
        place.coefficients[6] = -2;
        return { ...one, place };
      });
      const result = keepHolders(timed, pieces, [{ body: 1, interval: { start: 0, end: 1 } }]);
      assert.ok(result.success);
      const at = (second: number, side: "left" | "right") => {
        const read = frameMotion(timed, result.value.pieces, [linkFrame(1, 0)], second, side);
        assert.ok(read.success);
        const one = read.value[0]!;
        return [one.at.position.y, one.velocity.linear.y];
      };
      assert.deepEqual(at(1, "left"), [0, -2]);
      assert.deepEqual(at(1, "right"), [0, over ? -2 : 0]);
      if (over) {
        const [position, rate] = at(1 + over / 2, "right");
        assert.ok(Math.abs(position! + over / 4) < 1e-12 && Math.abs(rate! - 0.5) < 1e-12);
      }
      assert.deepEqual(at(1 + over, "right"), [0, 0]);
    });
  }
});

test.each([0.5, 0.25])("a %s second flight corrects its release without a force in midair", (duration) => {
  const rig = createBlockRig({ id: "box", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, sites: [] });
  const interval = { start: 1, end: 1 + duration };
  withTimed({
    ...TRIAL_SETTING, id: "release", end: atMoment("end"),
    bodies: [
      placeBody("carrier", rig, { place: TRIAL_ORIGIN }),
      placeBody("object", rig, { place: TRIAL_ORIGIN }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("release", 1), momentAt("end", interval.end),
      { type: "relation", id: "held", meet: "frames", lead: 1,
        during: spanOf(atMoment("begin"), atMoment("release")),
        a: onBody("carrier"), b: onBody("object") },
    ],
  }, (timed) => {
    const base = layBase(timed);
    assert.ok(base.success, JSON.stringify(base));
    const centre = standCurve("place", [0.5, 0, 0], interval);
    centre.coefficients[5] = 9.81 * duration / 2;
    centre.coefficients[6] = -9.81 / 2;
    const pieces = base.value.pieces.map((piece) =>
      piece.body === 1 && piece.interval.start === 1 ? { ...piece, place: centre } : piece,
    );
    const led = [{ body: 1, interval }];
    const mass = { interval, bodies: Int32Array.of(1), phase: 1, centre, mass: 1, load: null, leads: true };
    const before = keepHolders(timed, pieces, led);
    assert.ok(before.success);
    const flown = keepHolders(timed, pieces, led, before.value, [mass]);
    assert.ok(flown.success);
    const arc = flown.value.pieces.find((one) => one.body === 1 && one.interval.start === 1)!.place!;
    for (const share of [0, 0.25, 0.5, 0.75, 1]) {
      const { piece, seconds } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(arc.times, 1 + duration * share, share === 1 ? "left" : "right");
      assert.equal(AutoMovieGeometryCubicPieceOperations.cubicValue(arc.coefficients, 12 * piece, seconds), share / 2);
      assert.equal(AutoMovieGeometryCubicPieceOperations.cubicRate(arc.coefficients, 12 * piece, seconds), 0.5 / duration);
      assert.ok(Math.abs(AutoMovieGeometryCubicPieceOperations.cubicAcceleration(arc.coefficients, 12 * piece + 4, seconds) + 9.81) < 1e-12);
    }
    assert.deepEqual(flown, keepHolders(timed, pieces, led, undefined, [mass]));
    assert.deepEqual(keepHolders(timed, pieces, led, flown.value), before);
    const middle = 1 + duration / 2;
    for (const other of [
      { ...mass, leads: false },
      { ...mass, bodies: Int32Array.of(0, 1) },
      { ...mass, interval: { start: 1, end: middle } },
      { ...mass, interval: { start: middle, end: interval.end } },
    ]) {
      const changed = keepHolders(timed, pieces, led, flown.value, [other]);
      assert.ok(changed.success);
      assert.deepEqual(changed, before);
      assert.deepEqual(changed, keepHolders(timed, pieces, led, undefined, [other]));
      assert.deepEqual(keepHolders(timed, pieces, led, changed.value, [mass]), flown);
      for (const [i, one] of flown.value.pieces.entries())
        if (one.body === 0) assert.equal(changed.value.pieces[i], one);
    }
    const relative = [{ body: 1, interval, in: "bearer" as const }];
    assert.deepEqual(
      keepHolders(timed, pieces, relative, flown.value, [mass]),
      keepHolders(timed, pieces, relative),
    );
  });
});

test("bridging a holder-handover seam from rest uses a C² fade with exact zero initial acceleration", () => {
  const half = { x: 0.05, y: 0.05, z: 0.05 };
  const rig = createBlockRig({ id: "box", half, mass: 1, sites: [] });
  withTimed({
    ...TRIAL_SETTING,
    id: "zero-init-accel-fade",
    end: atMoment("end"),
    bodies: [
      placeBody("ground", rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 0 } } }, true),
      placeBody("jumper", rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.5, z: 0 } } }),
    ],
    statements: [
      momentAt("begin", 0),
      momentAt("land", 1),
      momentAt("end", 1.5),
      {
        type: "relation",
        id: "lands",
        meet: "frames",
        during: spanOf(atMoment("land"), atMoment("end")),
        a: onBody("ground"),
        b: onBody("jumper"),
        lead: 1,
      },
    ],
  }, (timed) => {
    const base = layBase(timed);
    assert.ok(base.success, JSON.stringify(base));
    const tiny = 1e-6;
    // Introduce a small 1 um handover discrepancy at `land` (1.0 s) on the held landing piece.
    const pieces = base.value.pieces.map((piece) => {
      if (piece.body !== 1) return piece;
      if (piece.interval.end === 1) {
        return { ...piece, place: standCurve("place", [tiny, 0.5, 0], piece.interval) };
      }
      if (piece.interval.start === 1) {
        return { ...piece, place: standCurve("place", [0, 0.5, 0], piece.interval) };
      }
      return piece;
    });
    const kept = keepHolders(timed, pieces, []);
    assert.ok(kept.success, JSON.stringify(kept));
    const landed = kept.value.pieces.find((one) => one.body === 1 && one.interval.start === 1)!;
    assert.ok(landed.place !== null);
    const { piece, seconds } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(landed.place.times, 1, "right");
    const accX = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(landed.place.coefficients, 12 * piece, seconds);
    const valStart = AutoMovieGeometryCubicPieceOperations.cubicValue(landed.place.coefficients, 12 * piece, seconds);
    const endLoc = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(landed.place.times, 1.5, "left");
    const valEnd = AutoMovieGeometryCubicPieceOperations.cubicValue(landed.place.coefficients, 12 * endLoc.piece, endLoc.seconds);
    assert.equal(accX, 0, "handover fade must not inject a nonzero acceleration step at start");
    assert.ok(Math.abs(valStart - tiny) <= 1e-15, "preserves handover position at start");
    assert.ok(Math.abs(valEnd) <= 1e-15, "runs out the handover difference by end");
  });
});
