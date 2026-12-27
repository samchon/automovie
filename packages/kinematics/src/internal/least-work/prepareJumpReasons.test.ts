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
