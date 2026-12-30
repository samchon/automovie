import type { IAutoMovieJudgement, IAutoMovieStagingPredicate } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { askBoom } from "../internal/test/askBoom";
import { refuseStaged } from "../internal/test/refuseStaged";
import { writeBoom } from "../internal/test/writeBoom";
import { AutoMovieKinematicsConditionJudging } from "./AutoMovieKinematicsConditionJudging";

describe("A predicate over a motion", (): void => {
  const reaches = (least: number): IAutoMovieStagingPredicate => ({
    type: "within", measure: { type: "coordinate", coordinate: { body: "excavator", of: "boom" } }, within: { least }, tolerance: 0.001,
  });
  const judge = (that: IAutoMovieStagingPredicate, first: boolean): IAutoMovieJudgement => {
    const { staging, schedule, motion } = writeBoom(30);
    return acceptStaged(AutoMovieKinematicsConditionJudging.judge({
      staging, schedule, motion, first, side: "right", interval: { start: 0, end: 6 }, statement: askBoom(staging, that),
    }));
  };
  // It is at 20 degrees where u squared less 6 u plus 7.2 is 0.
  const early: number = 3 - Math.sqrt(1.8), late: number = 3 + Math.sqrt(1.8);

  test("the windows change where the value passes the bound", (): void => {
    const { windows } = judge(reaches(20), false);
    assert.deepEqual(windows.map((window) => window.outcome.type), ["nearest", "met", "nearest"]);
    assert.ok(Math.abs((windows[1]?.interval.start ?? 0) - early) < 0.002);
    assert.ok(Math.abs((windows[1]?.interval.end ?? 0) - late) < 0.002);
  });

  test("the first moment is never late", (): void => {
    const { first } = judge(reaches(20), true);
    assert.ok(first !== null && first <= early && first > early - 0.002);
  });

  test("a value that is only just reached is found, and one that is not is never true", (): void => {
    const top = judge(reaches(29.9999), true).first;
    assert.ok(top !== null && Math.abs(top - 3) < 0.03);
    assert.equal(judge(reaches(30.1), true).first, null);
  });

  test("an open part leaves the whole open", (): void => {
    const open: IAutoMovieStagingPredicate = { type: "within", measure: { type: "effort", coordinate: { body: "excavator", of: "slew" } }, within: { most: 1 }, tolerance: 0.01 };
    assert.ok(judge({ type: "all", of: [reaches(-90), open] }, false).windows.every((window) => window.outcome.type === "untested"));
    assert.ok(judge({ type: "any", of: [reaches(-90), open] }, false).windows.every((window) => window.outcome.type === "met"));
  });

  test("a first second behind open time is the first certain one, and the open time is named", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    const open: IAutoMovieStagingPredicate = { type: "within", measure: { type: "effort", coordinate: { body: "excavator", of: "slew" } }, within: { most: 1 }, tolerance: 0.01 };
    const ask = (that: IAutoMovieStagingPredicate) => AutoMovieKinematicsConditionJudging.judge({
      staging, schedule, motion, first: true, side: "right", interval: { start: 0, end: 6 }, statement: askBoom(staging, that),
    });
    const answer = ask({ type: "any", of: [reaches(20), open] });
    assert.deepEqual(refuseStaged(answer).map(({ kind }) => kind), ["undecided"]);
    assert.ok(answer.value.first !== null && answer.value.first <= early && answer.value.first > early - 0.002);
    assert.deepEqual(answer.value.windows[0]?.outcome.type, "untested");
    assert.equal(answer.value.windows[0]?.interval.start, 0);
    // Where nothing is certain there is no second, and the windows say why.
    const never = acceptStaged(ask(open));
    assert.equal(never.first, null);
    assert.ok(never.windows.every(({ outcome }) => outcome.type === "untested"));
  });

  test("time outside the motion is judged at its nearest seconds", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    const ask = (start: number, end: number) => AutoMovieKinematicsConditionJudging.judge({
      staging, schedule, motion, first: false, side: "right", interval: { start, end }, statement: askBoom(staging, reaches(20)),
    });
    const outside = ask(-1, 9);
    assert.deepEqual(refuseStaged(outside).map(({ kind }) => kind), ["range"]);
    assert.deepEqual(outside.value, acceptStaged(ask(0, 6)));
  });

  test("a statement that asks nothing is untested", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    let curveReads = 0;
    const watchedMotion = {
      ...motion,
      get curves() {
        ++curveReads;
        return motion.curves;
      },
    };
    const answer = AutoMovieKinematicsConditionJudging.judge({ staging, schedule, motion: watchedMotion, first: true, side: "right", interval: { start: 1, end: 2 }, statement: 1e6 });
    assert.deepEqual(refuseStaged(answer).map(({ kind }) => kind), ["reference"]);
    assert.deepEqual(answer.value.windows.map(({ interval, outcome }) => [interval, outcome.type]), [[{ start: 1, end: 2 }, "untested"]]);
    assert.equal(answer.value.first, null);
    assert.equal(curveReads, 0);

    // Edit and restore parity against fresh judge, and first:true stops early compared to full-interval judging.
    const pred = reaches(20);
    const stmt = askBoom(staging, pred);
    const initial = acceptStaged(AutoMovieKinematicsConditionJudging.judge({ staging, schedule, motion, first: false, side: "right", interval: { start: 0, end: 6 }, statement: stmt }));
    const edited = acceptStaged(AutoMovieKinematicsConditionJudging.judge({ staging, schedule, motion, first: false, side: "right", interval: { start: 0, end: 6 }, statement: askBoom(staging, reaches(25)) }));
    const restored = acceptStaged(AutoMovieKinematicsConditionJudging.judge({ staging, schedule, motion, first: false, side: "right", interval: { start: 0, end: 6 }, statement: stmt }));
    assert.notDeepEqual(edited, initial);
    assert.deepEqual(restored, initial);
    const firstOnly = acceptStaged(AutoMovieKinematicsConditionJudging.judge({ staging, schedule, motion, first: true, side: "right", interval: { start: 0, end: 6 }, statement: stmt }));
    assert.ok(firstOnly.first !== null && firstOnly.windows.length < initial.windows.length);
  });
});
