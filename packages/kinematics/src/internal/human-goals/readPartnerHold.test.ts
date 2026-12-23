import type { IAutoMovieMotionHumanMeeting as Meeting, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { readPartnerHold } from "./readPartnerHold";

const row: Reader.IAction = {
  performer: "a", action: "hold", program: "hold", occurrence: { root: "hold", path: [], iterations: [] },
  role: null, overlay: null, entry: 1, interval: { start: 1, end: 9 }, entryBase: "standing", exitBase: "standing",
  defaults: [], variations: [], requested: undefined, decisive: null, events: [],
  instants: [["start", 1], ["meet", 3], ["change", 4], ["part", 6], ["end", 9]].map(([name, filmSecond]) =>
    ({ name: name as string, filmSecond: filmSecond as number })),
};
const palm: Meeting.ILinkHold<string> = { kind: "grip", effector: { type: "hand", side: "right" }, on: { type: "site", site: "palmLeft" } };

function read(link: { start: string; end?: string }, hold: Partial<Meeting.ILinkHold<string>> = {}) {
  return readPartnerHold(row, { partner: "b", ...link }, { ...palm, ...hold }, "right");
}

describe("readPartnerHold", () => {
  it("takes the span of its link and comes from the entry of the act", () => {
    const result = read({ start: "meet", end: "part" });
    assert.ok(result.success);
    const { begin, arrival, departure, end, names } = result.value;
    assert.deepEqual([begin, arrival, departure, end], [1, 3, 6, 9]);
    assert.equal(names.begin, undefined);
  });

  it("takes its own span and the phases next to it", () => {
    const result = read({ start: "start", end: "end" }, { start: "change", end: "part" });
    assert.ok(result.success);
    const { begin, arrival, departure, end, names } = result.value;
    assert.deepEqual([begin, arrival, departure, end], [3, 4, 6, 9]);
    assert.deepEqual(names, { begin: "meet", arrival: "change", departure: "part", end: "end" });
  });

  it("lasts to the end of the act without an end", () => {
    const result = read({ start: "meet" });
    assert.ok(result.success);
    assert.deepEqual([result.value.departure, result.value.end, result.value.names.end], [9, 9, undefined]);
  });

  it("refuses an unknown instant and a touch that opens before it closes", () => {
    for (const result of [read({ start: "never" }), read({ start: "meet" }, { end: "never" }), read({ start: "part", end: "meet" })]) {
      assert.ok(!result.success);
      assert.equal(result.errors[0]?.kind, "timing");
    }
  });
});
