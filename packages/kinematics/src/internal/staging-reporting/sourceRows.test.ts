import assert from "node:assert/strict";
import { test } from "vitest";

import { createContext } from "../motion-measuring/createContext";
import { drawChain } from "../test/drawChain";
import { playStated } from "../test/playStated";
import { answerSources } from "./answerSources";
import { askWithin } from "./askWithin";
import { couplingLimits } from "./couplingLimits";
import { sourceRows } from "./sourceRows";

const gap = 1 / 4096;
const far = 1_099_511_627_776;
const interval = { start: 0, end: 1 };

function slides(origin: number, leader: number | number[], follower: number | number[]) {
  const slide = (range: { least: number; most: number } | null): drawChain.IJoint => ({
    length: 0.1, motion: { type: "axes", axes: [{
      id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, rest: range === null ? 0 : origin, range,
    }] },
  });
  const least = origin - 3 * gap;
  const most = origin + 3 * gap;
  const rig = drawChain("slide", [slide({ least, most }), slide(null)], {
    couplings: [{
      type: "table", id: "ratio", leader: { of: "joint-1" }, follower: { of: "joint-2" },
      rows: [{ leader: least, follower: -1 }, { leader: origin, follower: 0 }, { leader: most, follower: 1 }],
    }],
  });
  return createContext(playStated({
    end: 1, statements: [],
    bodies: [{ id: "slide", rig, fixed: true, values: { "joint-1": leader, "joint-2": follower } }],
  }), null);
}

test("a table translated to a large origin keeps a third distinct from a quarter", () => {
  for (const origin of [0, far])
    for (const value of [1 / 3, 1 / 4]) {
      const context = slides(origin, origin + gap, value);
      const [limit] = couplingLimits(context, 0);
      assert.ok(limit);
      const asked = limit.ask(interval);
      const source = asked[0]!.source;
      for (const answer of [source.read(0, "right"), source.read(1, "left"), source.enclose(0, 1, null)]) {
        assert.ok(answer.type === "range");
        assert.equal(answer.first, value - 1 / 3);
        assert.equal(answer.last, answer.first);
      }
      const answers = answerSources(limit.direction, asked, limit.any, interval, "right", 0.001);
      assert.ok(answers.length);
      assert.equal(answers.every(({ outcome }) => outcome.type === "met"), value === 1 / 3);
    }
});

test("curve interval witnesses never extend one table plane through two hidden row changes", () => {
  const original = slides(0, [gap, -2 * gap, gap], 1);
  const rows = Float64Array.of(0, 0, gap / 4, 0, gap, 1);
  for (const start of [0, 9_007_199_254_740_992]) {
    const span = { start, end: start + 2 };
    const motion = {
      ...original.motion, interval: span,
      curves: original.motion.curves.map((curve) => ({ ...curve, times: Float64Array.of(start, span.end) })),
      bodies: original.motion.bodies.map((body) => ({ ...body, exists: [span] })),
    };
    const source = sourceRows({ ...original, motion }, 0, 1, 0, rows, 2, 1, span);
    for (const endpoint of [source.read(start, "right"), source.read(span.end, "left")])
      assert.ok(endpoint.type === "range" && endpoint.first === 0);
    const answers = answerSources(null, [askWithin(source, -Infinity, 0.5)], false, span, "right", 0.001, true);
    if (start === 0) {
      const middle = source.read(1, "right");
      assert.ok(middle.type === "range" && middle.first === 1);
      assert.ok(answers.some(({ outcome }) => outcome.type === "nearest"));
    } else {
      assert.equal(source.passes!(start, span.end, new Float64Array(4), 0.5), null);
      assert.equal(answers.length, 1);
      assert.equal(answers[0]!.worst, null);
      assert.equal(answers[0]!.outcome.type, "undecided");
      const wider = answerSources(null, [askWithin(source, -Infinity, 2)], false, span, "right", 0.001, true);
      assert.equal(wider.length, 1);
      assert.equal(wider[0]!.outcome.type, "met");
    }
  }
});

test("crossings visit the adjacent rows in either direction and retain both bound columns", () => {
  for (const count of [32, 64]) {
    const rows = Float64Array.from(Array.from({ length: count }, (_, i) =>
      [far + (i - count / 2) * gap, -i, i]).flat());
    for (const sign of [1, -1]) {
      const context = slides(far, [far - sign * gap, sign * 2 * gap], 0);
      let reads = 0;
      const counted = new Proxy(rows, { get(target, name) {
        if (name !== "length") ++reads;
        return Reflect.get(target, name);
      } });
      for (const column of [1, 2]) {
        const source = sourceRows(context, 0, 1, 0, counted, 3, column, interval);
        assert.deepEqual(source.cuts, [0, 0.5, 1]);
        for (const start of [0, 0.5]) {
          const bounds = source.enclose(start, start + 0.5, null);
          assert.ok(bounds.type === "range");
          const factor = column === 1 ? 1 : -1;
          assert.equal(bounds.first, factor * (count / 2 + sign * (2 * start - 1)));
          assert.equal(bounds.last, bounds.first + sign * factor);
        }
      }
      assert.ok(reads < 100, String(reads));
    }
  }
});
