import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { spanOf } from "../test/trial/spanOf";
import { reportStaging } from "./reportStaging";

test("growth is a decision even without a detailed report of corrections", () => {
  const rig = drawChain("arm", [{ length: 1 }]);
  const base = baseOf("initial", "arm", spanOf(atMoment("start"), atMoment("last")),
    ["start", "last"].map((id) => ({
      at: atMoment(id), values: [{ of: "joint-1", axis: "turn", value: 0 }],
    })));
  const write = (rate: number) => playStated({
    end: 2, statements: [base],
    bodies: [{ id: "arm", fixed: true, rig, values: { "joint-1": [0, rate] } }],
  });
  const laid = write(0).motion;
  for (const rate of [0, 1]) {
    const played = write(rate);
    for (const detailed of [false, true]) {
      const report = acceptStaged(reportStaging({
        ...played,
        staging: {
          ...played.staging,
          staging: { ...played.staging.staging, report: detailed ? ["corrections"] : [] },
        },
        laid, assumed: [], untested: [], rounds: [], held: [], masses: [],
      }));
      const own = report.statements[played.numberOf("initial")]!;
      assert.deepEqual(own.assumed.filter(({ type }) => type === "growth"), rate ? [{ type: "growth" }] : []);
      if (detailed) assert.equal(report.corrections?.length, rate ? 1 : 0);
      else assert.equal(report.corrections, null);
    }
  }
});

test("each handed decision is read once and stays with its own instant", () => {
  for (const size of [32, 64]) {
    const played = playStated({
      end: size, bodies: [], statements: [],
      instants: Object.fromEntries(Array.from({ length: size - 1 }, (_, i) => ["at" + i, i + 1])),
    });
    let reads = 0;
    const assumed = played.staging.statements.flatMap((_, number) => number % 2 ? [{
      get statement() {
        ++reads;
        return number;
      },
      what: { type: "duration" as const },
    }] : []).reverse();
    const report = acceptStaged(reportStaging({
      ...played, laid: null, assumed, untested: [], rounds: [], held: [], masses: [],
    }));
    assert.equal(reads, assumed.length);
    for (const [number, entry] of report.statements.entries())
      assert.deepEqual(entry.assumed, number % 2 ? [{ type: "duration" }] : []);
  }
});
