import type { IAutoMovieShotMoment, IAutoMovieStagedEvent, IAutoMovieStagedMotion, IAutoMovieStagingReport } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareStagedInstant } from "./prepareStagedInstant";
import { stagedInstant } from "./stagedInstant";

function event(kind: IAutoMovieStagedEvent["kind"], second: number, path: readonly string[], passes: readonly number[]): IAutoMovieStagedEvent {
  return {
    kind, second, statement: { path, passes }, bodies: Int32Array.of(0), relation: -1,
    normal: null, point: null, impulse: null, speed: null,
  };
}

/** Two rounds of three passes, one lone instant and one that was never reached. */
const motion: Pick<IAutoMovieStagedMotion, "instants" | "events"> = {
  instants: [
    ...[0, 1].flatMap((round) => [0, 1, 2].map((pass) =>
      ({ statement: { path: ["round", "turn", "top"], passes: [round, pass] }, second: 10 * round + pass }))),
    { statement: { path: ["other", "top"], passes: [] }, second: 40 },
    { statement: { path: ["miss"], passes: [] }, second: null },
  ],
  events: [
    event("begin", 1.5, ["round", "hold"], [0]), event("end", 2.5, ["round", "hold"], [0]),
    event("begin", 11.5, ["round", "hold"], [1]),
  ],
};

function read(
  moment: Pick<IAutoMovieShotMoment, "path" | "passes" | "side">,
  report: Pick<IAutoMovieStagingReport, "statements"> | null = null,
): number | string {
  const result: ReturnType<typeof stagedInstant> = stagedInstant({}, motion, report, moment);
  return result.success ? result.value : result.errors[0]!.reason;
}

test("each pass has its own second, and a negative pass counts back inside the passes before it", (): void => {
  const path: readonly [string, string, string] = ["round", "turn", "top"];
  assert.equal(read({ path, passes: [0, 2], side: "at" }), 2);
  assert.equal(read({ path, passes: [1, 0], side: "at" }), 10);
  assert.equal(read({ path, passes: [-1, -1], side: "at" }), 12);
  assert.equal(read({ path, passes: [0, -3], side: "at" }), 0);
});

test("the two ends of a statement are read from their events", (): void => {
  assert.equal(read({ path: ["round", "hold"], passes: [0], side: "begin" }), 1.5);
  assert.equal(read({ path: ["round", "hold"], passes: [0], side: "end" }), 2.5);
  assert.equal(read({ path: ["round", "hold"], passes: [-1], side: "begin" }), 11.5);
});

test("a pass that does not exist is refused with the passes that do", (): void => {
  for (const passes of [[0, 3], [0, -4], [0], []]) {
    const reason: number | string = read({ path: ["round", "turn", "top"], passes, side: "at" });
    assert.ok(typeof reason === "string" && reason.includes("round/turn/top#0.2"), String(reason));
  }
});

test("a wrong path is refused with the moments of the same last id, and never answered by one of them", (): void => {
  const reason: number | string = read({ path: ["round", "top"], passes: [], side: "at" });
  assert.ok(typeof reason === "string" && reason.includes("other/top"));
  assert.ok(typeof read({ path: ["round", "nothing"], passes: [], side: "at" }) === "string");
});

test("an instant that was not reached is refused with the answer of its statement", (): void => {
  const reason: number | string = read({ path: ["miss"], passes: [], side: "at" }, { statements: [{
    statement: { path: ["miss"], passes: [] }, unread: [], assumed: [], removed: null,
    answers: [{ interval: { start: 0, end: 1 }, part: null, outcome: { type: "untested", missing: "mass" }, worst: null }],
  }] });
  assert.ok(typeof reason === "string" && reason.includes("not reached") && reason.includes("untested"));
});

test("one lookup per occurrence serves every bound on a shot clock", () => {
  for (const count of [8, 16]) {
    let reads = 0;
    const instants = Array.from({ length: count }, (_, i) => ({
      get statement() { ++reads; return { path: ["a/b"], passes: [0, i] }; },
      second: i,
    }));
    const at = prepareStagedInstant({
      instants: [...instants,
        { statement: { path: ["a", "b"], passes: [0, 0] }, second: 99 },
        { statement: { path: ["a/b"], passes: [0, 0] }, second: 100 },
        { statement: { path: ["a/b"], passes: [1, 0] }, second: 101 }],
      events: [],
    }, null);
    assert.equal(reads, 0);
    for (let i = 0; i < count; ++i)
      assert.deepEqual(at({ side: "at", path: ["a/b"], passes: [0, i - count] }), { success: true, value: i });
    assert.deepEqual(at({ side: "at", path: ["a", "b"], passes: [0, 0] }), { success: true, value: 99 });
    assert.deepEqual(at({ side: "at", path: ["a/b"], passes: [-1, -1] }), { success: true, value: 101 });
    assert.equal(reads, count);
  }
});
