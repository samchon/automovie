import assert from "node:assert/strict";
import { test } from "vitest";

import { traceMotionDemand } from "../least-work/traceMotionDemand";
import { findReads } from "../staging-reading/findReads";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { prepareOrder } from "./prepareOrder";

test("a scalar channel without a reader leaves its neighbour's solve unless a tie needs them both", (): void => {
  const channels = ["left", "right"].map((id) => ({ id, unit: "share" as const, range: { least: 0, most: 1 }, rest: 0 }));
  const { staging } = stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 1 }], { channels }), fixed: true }],
    statements: channels.map(({ id }) => ({
      type: "goal", id: id + "Goal", when: { type: "moment", at: atMoment("start") },
      aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "arm", of: id } }, within: { least: 0.5, most: 0.5 } },
    })),
  });
  const base = findReads(staging);
  const row = Int32Array.of(2, 3);
  for (const tied of [false, true]) {
    const reads = tied ? { ...base, ties: [{ by: "coupling" as const, reads: row, unknowns: row, moves: true }] } : base;
    const demand = traceMotionDemand({ staging, reads, outputs: [
      { body: 0, links: new Int32Array(), channels: Int32Array.of(1), from: 0, to: 1 },
    ] });
    const solve = prepareOrder(staging, reads);
    const asked = { active: Int32Array.of(2, 3), rows: new Int32Array(), open: null, demand };
    const order = solve(asked);
    assert.deepEqual(order.parts.flatMap(({ statements }) => [...statements]), tied ? [2, 3] : [2]);
    assert.equal(solve({ ...asked, active: asked.active.slice() }), order);
  }
});

test("a scalar channel reads its incident ties once and a passive tie joins only open ends", (): void => {
  for (const count of [8, 16]) {
    const channels = Array.from({ length: 2 * count }, (_, index) => ({
      id: `slider-${index}`, unit: "share" as const, range: { least: 0, most: 1 }, rest: 0,
    }));
    const { staging } = stateBodies({
      bodies: [{ rig: drawChain("arm", [{ length: 1 }], { channels }), fixed: true }],
      statements: channels.slice(-2).map(({ id }) => ({
        type: "goal", id: id + "Goal", when: { type: "moment", at: atMoment("start") },
        aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "arm", of: id } }, within: { least: 0.5, most: 0.5 } },
      })),
    });
    const seen: number[] = [];
    const ties = Array.from({ length: count }, (_, index) => {
      const row = Int32Array.of(2 + index * 2, 3 + index * 2);
      return {
        by: "coupling" as const, reads: row, moves: false,
        get unknowns() {
          seen.push(index);
          return row;
        },
      };
    });
    const order = prepareOrder(staging, { ...findReads(staging), ties });
    assert.deepEqual(seen, [...ties.keys()]);
    const ask = (...numbers: number[]) => order({ active: Int32Array.from(numbers), rows: new Int32Array(), open: null });
    const single = ask(2);
    assert.deepEqual(single.parts[0]!.unknowns[0]!.coordinates, Int32Array.of(2 * count - 1));
    const pair = ask(2, 3);
    assert.equal(pair.parts.length, 1);
    assert.deepEqual(pair.parts[0]!.unknowns[0]!.coordinates, Int32Array.of(2 * count - 1, 2 * count));
    assert.equal(ask(2), single);
    assert.deepEqual(seen.slice(count), [count - 1, count - 1]);
  }
});
