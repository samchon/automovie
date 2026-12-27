import type { IAutoMovieStagingAnswer } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { instantRange } from "../motion-measuring/instantRange";
import { rangeOf } from "../motion-measuring/rangeOf";
import { sampleSeen } from "../motion-measuring/sampleSeen";
import { answerSources } from "./answerSources";
import { askWithin } from "./askWithin";

/** The tolerance of time, and all the time that is asked for, so that nothing is halved. */
const TIME: number = 0.001;

/** 2 m in the middle and 0 at both ends. */
const heightAt = (second: number): number => (Math.abs(second - TIME / 2) < TIME / 4 ? 2 : 0);

/** The middle is read. */
const READ: IMeasureSource = { unit: "m", cuts: [], ...sampleSeen((second) => instantRange(heightAt(second))) };

/** Only the ends are read, and the middle is known by a bound that may be too wide. */
const BOUNDED: IMeasureSource = {
  unit: "m", cuts: [],
  enclose: (start, end) => rangeOf({ least: 0, most: 2, first: heightAt(start), last: heightAt(end) }, "proof"),
  read: (second) => instantRange(heightAt(second)),
};

const answer = (sources: readonly IMeasureSource[], any: boolean, every: boolean): readonly IAutoMovieStagingAnswer[] =>
  answerSources(null, sources.map((source) => askWithin(source, -Infinity, 1, 0.1)), any, { start: 0, end: TIME }, "right", TIME, every);

describe("A value beyond a bound within one tolerance of time", (): void => {
  test("is a miss where every second has to keep the bound, with its own size", (): void => {
    const [one, ...others] = answer([READ], false, true);
    assert.equal(others.length, 0);
    assert.ok(one!.outcome.type === "nearest", JSON.stringify(one));
    assert.ok(Math.abs(one!.outcome.remains.value - 1) < 1e-9, JSON.stringify(one));
    assert.equal(one!.worst, TIME / 2);
  });

  test.each([
    { name: "where it is asked when the bound holds", sources: [READ], any: false, every: false },
    { name: "where another measure may hold at that second", sources: [READ, READ], any: true, every: true },
    { name: "where no reading has reached the bound", sources: [BOUNDED], any: false, every: true },
  ])("stays undecided $name", ({ sources, any, every }): void => {
    assert.deepEqual(answer(sources, any, every).map(({ outcome }) => outcome.type), ["undecided"]);
  });
});
