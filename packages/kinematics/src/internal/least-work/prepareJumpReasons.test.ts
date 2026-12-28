import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { strikeBodies } from "../strike-resolving/strikeBodies";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { prepareJumpReasons } from "./prepareJumpReasons";

test("fixed endpoint acceleration indexes both sides of each handover before a blow", () => {
  for (const count of [4, 8]) {
    const ids = Array.from({ length: count + 1 }, (_, i) => i === 0 ? "start" : i === count ? "last" : `at-${i}`);
    const { staging, seconds } = stateBodies({
      bodies: ["hand", "first", "other", "held", "elsewhere"].map((id) => ({
        rig: drawChain(id, [{ length: 0.2 }]),
      })),
      statements: [
        meetAt("heldAll", spanOf(atMoment("start"), atMoment("last")), onBody("first"), onBody("held")),
        ...ids.slice(0, -1).map((id, i) => meetAt(
          `join-${i}`, spanOf(atMoment(id), atMoment(ids[i + 1]!)), onBody("hand"),
          onBody(i % 2 === 0 ? "first" : "other"),
        )),
      ],
      instants: Object.fromEntries(ids.map((id, i) => [id, i])),
    });
    const schedule = { seconds, phases: [], missed: [] };
    let reads: number = 0;
    const counted = { ...staging, statements: staging.statements.map((one) => ({
      ...one, get statement() { ++reads; return one.statement; },
    })) };
    const edges = new Set<number>();
    const reasons = prepareJumpReasons({ staging: counted, schedule }, edges);
    assert.deepEqual([...edges].sort((a, b) => a - b), ids.map((_, i) => i));
    reads = 0;
    for (let second = count - 1; second > 0; --second) {
      const quiet = reasons(second);
      assert.deepEqual(quiet, new Set([0, 1, 2]));
      const blows = [{ second, bodies: [0] }, { second, bodies: [4] }];
      const struck = reasons(second, blows);
      assert.deepEqual(struck, new Set([0, 1, 2, 3, 4]));
      assert.deepEqual(struck, strikeBodies({ staging, schedule }, second, [0, 4]));
      assert.equal(reasons(second), quiet);
    }
    assert.equal(reads, 0, "a new edge must not rescan the declarations");
  }
});

test("a blow can reach through a joint on a fixed root, while a quiet contact and a force cannot", () => {
  const whole = spanOf(atMoment("start"), atMoment("last"));
  const part = spanOf(atMoment("hit"), atMoment("last"));
  for (const speed of [0, 1]) {
    const { staging, seconds } = stateBodies({
      bodies: ["arm", "bag", "hand"].map((id) => ({
        rig: drawChain(id, [{ length: 0.2 }]), fixed: id === "arm",
      })),
      statements: [
        meetAt("held", whole, onBody("arm", "tip"), onBody("bag")),
        meetAt("hitArm", part, onBody("hand"), onBody("arm", "tip"), { begin: { over: 0, speed } }),
        {
          type: "influence", id: "push", when: spanOf(atMoment("pushes"), atMoment("last")),
          law: { type: "force", at: onBody("arm", "tip"), in: { type: "world" }, force: { x: 0, y: 0, z: 1 } },
        },
      ],
      instants: { start: 0, pushes: 0.25, hit: 0.5, last: 1 },
    });
    const timed = { staging, schedule: { seconds, phases: [], missed: [] } };
    const reasons = prepareJumpReasons(timed);
    const expected = new Set(speed ? [0, 1, 2] : [0, 2]);
    assert.deepEqual(reasons(0.5), expected);
    assert.deepEqual(strikeBodies(timed, 0.5), expected);
    assert.deepEqual(reasons(0.25), new Set());
    assert.deepEqual(strikeBodies(timed, 0.25), new Set());
    assert.deepEqual(reasons(0.25, [{ second: 0.25, bodies: [0, 2] }]), new Set([0, 1, 2]));
    assert.deepEqual(strikeBodies(timed, 0.25, [0, 2]), new Set([0, 1, 2]));
  }
});

test("a strike reaches what hangs on the struck body but nothing behind a fixed one, and each second is worked out once", (): void => {
  const whole = spanOf(atMoment("start"), atMoment("last"));
  const relations: readonly IAutoMovieStagingStatement[] = [
    meetAt("hangs", whole, onBody("hand"), onBody("bag")),
    meetAt("rests", whole, onBody("floor", "top"), onBody("chair")),
    meetAt("lands", spanOf(atMoment("hit"), atMoment("last")), onBody("floor", "top"), onBody("bag"), { begin: { over: 0, speed: 1 } }),
  ];
  const chain = (id: string) => ({ rig: drawChain(id, [{ length: 0.2 }]) });
  for (const statements of [relations, [...relations].reverse()]) {
    const { staging, seconds } = stateBodies({
      bodies: [{ rig: GROUND_RIG, id: "floor", fixed: true }, chain("hand"), chain("bag"), chain("chair"), chain("bird")],
      statements, instants: { start: 0, hit: 0.5, last: 1 },
    });
    let reads: number = 0;
    const counted = { ...staging, statements: staging.statements.map((one) => ({ ...one, get statement() {
      ++reads;
      return one.statement;
    } })) };
    const reasonsAt = prepareJumpReasons({
      staging: counted, schedule: { seconds, phases: [], missed: [] },
    });
    const free = (second: number): readonly string[] =>
      staging.bodies.flatMap(({ id, fixed }, body) => (!fixed && reasonsAt(second).has(body) ? [id] : []));
    assert.deepEqual(free(0.5), ["hand", "bag"]);
    // Whatever begins or ends touches all but the bird, and between two edges nothing strikes.
    assert.deepEqual([free(0), free(1)], [["hand", "bag", "chair"], ["hand", "bag", "chair"]]);
    reads = 0;
    assert.deepEqual([free(0.25), free(0.5), free(0.75), free(1), free(7)], [[], ["hand", "bag"], [], ["hand", "bag", "chair"], []]);
    assert.equal(reads, 0);
    // A blow that a movement brings between two edges goes on like any other one, and only at its second.
    const blows = [{ second: 0.25, bodies: [1, 4] }];
    const all = (second: number): readonly string[] => [...reasonsAt(second, blows)].sort((a, b) => a - b).map((body) => staging.bodies[body]!.id);
    assert.deepEqual([all(0.25), all(0.75), free(0.25)], [["hand", "bag", "bird"], [], []]);
    // The floor stands fixed, so what lies on it feels nothing of a blow on it.
    assert.deepEqual([...reasonsAt(0.75, [{ second: 0.75, bodies: [0, 4] }])].sort((a, b) => a - b), [0, 4]);
  }
});

test("indexes blows by second once per array instead of rescanning on every knot query", (): void => {
  const { staging, seconds } = stateBodies({
    bodies: [{ rig: drawChain("a", [{ length: 0.2 }]) }, { rig: drawChain("b", [{ length: 0.2 }]) }],
    statements: [],
    instants: { start: 0, last: 100 },
  });
  const reasonsAt = prepareJumpReasons({ staging, schedule: { seconds, phases: [], missed: [] } });
  const rawBlows = Array.from({ length: 64 }, (_, i) => ({ second: 10 + i, bodies: [0] }));
  let blowReads: number = 0;
  const blows = new Proxy(rawBlows, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^[0-9]+$/.test(key)) ++blowReads;
      return Reflect.get(target, key, receiver);
    },
  });
  for (let q: number = 0; q < 32; ++q) {
    assert.deepEqual(reasonsAt(0.25 + q * 0.1, blows), new Set());
  }
  assert.deepEqual(reasonsAt(15, blows), new Set([0]));
  // Indexing once reads 64 entries; scanning per query reads 33 * 64 = 2112.
  assert.ok(blowReads <= 128, `expected <= 128 blow reads, got ${blowReads}`);
});
