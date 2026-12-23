import type { IAutoMovieJudgement, IAutoMovieStagingPredicate } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { askBoom } from "../internal/test/askBoom";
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
});
