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
