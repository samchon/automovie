import type { IAutoMovieStagingCycle } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import type { IReadingEntry } from "./IReadingEntry";
import { createReading } from "./createReading";
import { findEntry } from "./findEntry";
import { listStatements } from "./listStatements";

test("pass names read siblings once, keep suffixes distinct and see an added cycle", () => {
  for (const count of [1, 32, 64]) {
    let scans = 0;
    class Entries extends Map<string, IReadingEntry> {
      public override values() {
        ++scans;
        return super.values();
      }
    }
    const state = createReading("pass", {
      ...TRIAL_SETTING, id: "names", end: atMoment("end"), bodies: [], statements: [],
    }, {}, { groups: () => null, ran: () => null, needed: () => null });
    const reading = { ...state, top: { ...state.top, entries: new Entries() } };
    const cycle = (id: string): IAutoMovieStagingCycle => ({
      type: "cycle", id, from: atMoment("start"), period: { least: 1, most: 1 },
      until: { type: "passes", count },
      members: [{ phase: 0, statements: [{ type: "instant", id: "low" }, { type: "instant", id: "low1" }] }],
    });
    listStatements(reading, [
      ...Array.from({ length: count }, (_, i) => ({ type: "instant" as const, id: "beside" + i })),
      cycle("first"),
    ], ["statements"]);
    const lookup = (id: string, pass: number) => findEntry(reading, ["name"], reading.top, id, { pass });
    for (let i = 0; i < count; ++i)
      for (const id of ["low", "low1"]) {
        const found = lookup(id, i);
        assert.equal(found?.entry.node.id, id);
        assert.equal(found?.entry.scope.pass, i);
        assert.equal(lookup(id, i - count)?.entry, found?.entry);
      }
    assert.equal(scans, 1);
    assert.equal(lookup("low", count), null);
    listStatements(reading, [cycle("second")], ["more"]);
    assert.equal(lookup("low", 0), null);
    assert.equal(scans, 2);
    assert.deepEqual(reading.report.errors.map(({ kind }) => kind), ["range", "ambiguous"]);
    assert.match(reading.report.errors[1]!.reason, /"first" and "second"/u);
  }
});
