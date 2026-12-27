import assert from "node:assert/strict";
import { test } from "vitest";

import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { wishFrame } from "../test/wishFrame";
import { appendReads } from "./appendReads";
import { findReads } from "./findReads";
import { prepareWishes } from "./prepareWishes";

test("a nested wish marks only its moving end and answers all coupling directions in one walk", (): void => {
  const { staging } = stateBodies({
    bodies: ["arm", "target"].map((id) => ({ rig: drawChain(id, [{ length: 1 }]) })),
    statements: [wishFrame({
      id: "armAtTarget", of: offsetFrom(onBody("arm", "tip"), { x: 0, y: 1, z: 0 }),
      around: onBody("target", "tip"), hold: { x: 0 },
    })],
  });
  let visits = 0;
  const wishes = prepareWishes({ ...staging, statements: staging.statements.map((one) => ({
    ...one,
    get statement() {
      ++visits;
      return one.statement;
    },
  })) });
  assert.equal(visits, 0);
  for (let index = 0; index < 32; ++index) {
    assert.equal(wishes(1), false);
    assert.equal(wishes(0), true);
  }
  assert.equal(visits, staging.statements.length);
});

test("appending many goals directs each table by its own leader", (): void => {
  for (const count of [2, 32]) {
    const followers = Array.from({ length: count }, (_, i) => `arm-${i}`);
    for (const ids of [["leader", ...followers], [...followers, "leader"]]) {
      const { staging, numbers } = stateBodies({
        bodies: ids.map((id) => ({ rig: drawChain(id, [{ length: 1 }]), fixed: true })),
        statements: [
          ...followers.map((body) => ({
            type: "coupling" as const, id: `table-${body}`, during: spanOf(atMoment("start"), atMoment("last")),
            tie: {
              type: "table" as const,
              leader: { type: "coordinate" as const, coordinate: { body: "leader", of: "joint-1" } },
              follower: { type: "coordinate" as const, coordinate: { body, of: "joint-1" } },
              rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 45 }],
            },
          })),
          {
            type: "keys", body: "leader", id: "drive", pace: { type: "keyed" },
            keys: ["start", "last"].map((id, i) => ({
              at: atMoment(id), values: [{ of: "joint-1", axis: "turn", value: i * 40 }],
            })),
          },
          goalOnValue({
            id: "firstArm", at: atMoment("last"), body: followers[0]!, of: "joint-1", axis: "turn", value: 20, spread: 0,
          }),
        ],
      });
      const neither = findReads({ ...staging, statements: staging.statements.slice(0, -2) });
      const led = { ...staging, statements: staging.statements.slice(0, -1) };
      // Observe the tables and their one key row, without the clock declarations.
      let visits = 0;
      const wished = prepareWishes({
        ...led,
        statements: led.statements.slice(2).map((one) => ({
          ...one,
          get statement() {
            ++visits;
            return one.statement;
          },
        })),
      });
      for (const body of followers) {
        assert.equal(wished(ids.indexOf("leader")), true);
        assert.equal(wished(ids.indexOf(body)), false);
      }
      assert.equal(visits, count + 1);
      const one = appendReads(led, neither);
      const both = appendReads(staging, one);
      assert.deepEqual(one, findReads(led));
      assert.deepEqual(both, findReads(staging));
      for (const body of followers) {
        const at = numbers.get(`table-${body}`)!;
        const leader = both.roots[ids.indexOf("leader")]! + 1;
        const follower = both.roots[ids.indexOf(body)]! + 1;
        const pair = Int32Array.of(leader, follower).sort();
        assert.deepEqual(neither.statements[at]!.moves, pair);
        assert.deepEqual(one.statements[at]!.moves, Int32Array.of(follower));
        assert.deepEqual(both.statements[at]!.moves, body === followers[0] ? pair : Int32Array.of(follower));
        assert.deepEqual(both.statements[at]!.reads, pair);
      }
    }
  }
});
