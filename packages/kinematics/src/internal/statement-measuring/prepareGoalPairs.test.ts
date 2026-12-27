import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSolids } from "../edge-passing/prepareSolids";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { boundSolids } from "./boundSolids";
import { prepareGoalPairs } from "./prepareGoalPairs";

test("carried links enter an inside goal on pickup and leave it at release", () => {
  const contact = meetAt("carry", spanOf(atMoment("half"), atMoment("end")),
    onBody("cart", "top"), onBody("crate", "under"), { lead: 1 });
  withTimed(createDrive([contact, {
    type: "goal", id: "inside", when: { type: "moment", at: atMoment("half") },
    aim: {
      type: "measure", within: { least: 0 },
      measure: { type: "inside", group: { bodies: ["cart"], carried: true }, volume: { bodies: ["box"] } },
    },
  }]), (timed) => {
    const read = prepareGoalPairs(timed, prepareSolids(timed).prepared);
    const before = read(5, 2, "left");
    const during = read(5, 2, "right");
    assert.deepEqual(before.map(({ pair }) => pair.a), [0]);
    assert.deepEqual(during.map(({ pair }) => [pair.type, pair.a, pair.b]), [["inside", 0, 2], ["inside", 1, 2]]);
    assert.equal(read(5, 3, "right"), during);
    assert.equal(read(5, 4, "right"), before);
  });
});

test("each inner link takes its best wall before the least clearance bounds the group", () => {
  const solids = [-0.8, 0.15, 0.1, -2].map((distance, pair) => ({
    pair, distance, inner: pair >> 1, exact: true, drifts: true, change: Float64Array.of(pair),
  }));
  const rows = boundSolids(solids, () => 0, { least: 0, most: 0.12, leastRate: 0, mostRate: 0 }, 0, 0.001);
  assert.deepEqual(rows.map((row) => [row.pair, row.value, row.asked.most, row.change[0]]),
    [[1, 0.15, Infinity, 1], [2, 0.1, 0.12, 2]]);
});
