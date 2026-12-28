import type {
  IAutoMovieInstantReference,
  IAutoMovieNumberTable,
  IAutoMovieStagingManner,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { refuseStaged } from "../test/refuseStaged";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { resolveStatement } from "./resolveStatement";

const byHaste = (least: number, most: number, otherwise?: number): IAutoMovieNumberTable => ({
  type: "table",
  by: "haste",
  rows: [{ at: 0, value: least }, { at: 1, value: most }],
  ...(otherwise === undefined ? {} : { otherwise }),
});

const mannerOf = (
  id: string,
  from: IAutoMovieInstantReference,
  to: IAutoMovieInstantReference | null,
  value: number,
  of?: readonly string[],
): IAutoMovieStagingManner => ({
  type: "manner",
  id,
  body: "box",
  during: { type: "interval", from, to },
  ...(of === undefined ? {} : { of }),
  values: [{ name: "haste", value }],
  seed: 7,
});

const forceGoal = (
  id: string,
  at: IAutoMovieInstantReference,
  table: IAutoMovieNumberTable,
): IAutoMovieStagingStatement => ({
  type: "influence",
  id,
  when: { type: "interval", from: at, to: atMoment("end") },
  law: {
    type: "force",
    in: TRIAL_WORLD,
    at: onBody("box"),
    force: { x: table, y: 0, z: 0 },
  },
});

const forceXOf = (statements: readonly IAutoMovieStagingStatement[]): number => {
  const resolved = acceptStaged(readStaged(createDrive(statements)));
  const last = resolved.statements.at(-1)!.statement;
  assert.ok(last.type === "influence" && last.law.type === "force");
  return last.law.force.x;
};

describe("isInForce half-open interval cuts", (): void => {
  test("excludes the right endpoint of [from, to) at a shared cut regardless of sibling order", (): void => {
    const first = mannerOf("early", atMoment("begin"), atMoment("half"), 0, ["push"]);
    const second = mannerOf("late", atMoment("half"), atMoment("end"), 1, ["push"]);
    const target = forceGoal("push", atMoment("half"), byHaste(2, 8));

    near(forceXOf([first, second, target]), 8, 1e-12, "early then late picks late");
    near(forceXOf([second, first, target]), 8, 1e-12, "late then early picks late");
    near(forceXOf([first, second, forceGoal("push", atMoment("begin"), byHaste(2, 8))]), 2, 1e-12, "before cut picks early");
    near(forceXOf([first, forceGoal("push", atMoment("half"), byHaste(2, 8, 9))]), 9, 1e-12, "old-only falls back to otherwise at cut");
  });

  test("handles open null end, equal-constrained moments, and undecided <= bounds", (): void => {
    const openManner = mannerOf("all", atMoment("begin"), null, 1, ["atEnd"]);
    const atEndGoal: IAutoMovieStagingStatement = {
      type: "goal",
      id: "atEnd",
      when: { type: "moment", at: atMoment("end") },
      aim: {
        type: "frame",
        frame: onBody("box"),
        in: TRIAL_WORLD,
        tolerance: { distance: byHaste(0.01, 0.05) },
      },
    };
    const endResult = acceptStaged(readStaged(createDrive([openManner, atEndGoal])));
    const endStmt = endResult.statements.at(-1)!.statement;
    assert.ok(endStmt.type === "goal" && endStmt.aim.type === "frame");
    near(endStmt.aim.tolerance!.distance!, 0.05, 1e-12, "to: null covers end");

    // Distinct moment constrained to equal half is excluded by [begin, half) and covered by [half, end).
    const cutCopy: IAutoMovieStagingStatement = {
      type: "instant",
      id: "cutCopy",
      bounds: [{ after: atMoment("half"), least: 0, most: 0 }],
    };
    const early = mannerOf("early", atMoment("begin"), atMoment("half"), 0, ["push"]);
    const late = mannerOf("late", atMoment("half"), atMoment("end"), 1, ["push"]);
    near(forceXOf([cutCopy, early, late, forceGoal("push", atMoment("cutCopy"), byHaste(2, 8))]), 8, 1e-12, "equal-constrained moment picks late");

    // Moment with only maybe <= half (least: 0 before half) stays undecided for [begin, half).
    const maybe: IAutoMovieStagingStatement = {
      type: "instant",
      id: "maybe",
      bounds: [{ after: atMoment("begin"), least: 0 }],
    };
    const cutAfterMaybe: IAutoMovieStagingStatement = {
      type: "instant",
      id: "cut",
      bounds: [{ after: atMoment("maybe"), least: 0 }],
    };
    const undecided = readStaged(createDrive([
      maybe,
      cutAfterMaybe,
      mannerOf("early", atMoment("begin"), atMoment("cut"), 0, ["push"]),
      forceGoal("push", atMoment("maybe"), byHaste(2, 8)),
    ]));
    assert.equal(undecided.success, false);
    assert.ok(refuseStaged(undecided).some(({ kind }) => kind === "ambiguous"));
  });

  test("does not mutate closed staging graphs on external table offsets", (): void => {
    const bodyManner: IAutoMovieStagingManner = {
      type: "manner",
      id: "bodyHaste",
      body: "box",
      during: spanOf(atMoment("begin")),
      values: [{ name: "haste", value: 0.5 }],
      seed: 7,
    };
    const namedManner: IAutoMovieStagingManner = {
      type: "manner",
      id: "lateHaste",
      body: "box",
      during: spanOf(atMoment("begin")),
      of: ["late"],
      values: [{ name: "haste", value: 0.5 }],
      seed: 7,
    };
    const mark: IAutoMovieStagingStatement = {
      type: "instant",
      id: "late",
      bounds: [{ after: { type: "instant", id: "begin", offset: byHaste(0.25, 0.75) }, least: 0, most: 0 }],
    };
    withTimed(createDrive([mark, bodyManner, namedManner]), ({ staging, schedule }) => {
      const momentsBefore: number = staging.moments.length;
      const durationsBefore: number = staging.durations.length;

      const existing = resolveStatement({
        staging,
        statement: {
          type: "goal",
          id: "asksExisting",
          when: { type: "moment", at: { type: "instant", id: "begin", offset: byHaste(0.25, 0.75) } },
          aim: { type: "frame", frame: onBody("box"), in: TRIAL_WORLD },
        },
      });
      assert.equal(existing.success, true);
      assert.ok(existing.value.from >= 0 && existing.value.from < momentsBefore);
      near(schedule.seconds[existing.value.from]!, 0.5, 1e-12, "existing table moment");
      assert.equal(staging.moments.length, momentsBefore);
      assert.equal(staging.durations.length, durationsBefore);

      const absent = resolveStatement({
        staging,
        statement: {
          type: "goal",
          id: "asksAbsent",
          when: { type: "moment", at: { type: "instant", id: "begin", offset: byHaste(0.1, 0.2) } },
          aim: { type: "frame", frame: onBody("box"), in: TRIAL_WORLD },
        },
      });
      assert.equal(absent.success, false);
      assert.ok(absent.errors.some(({ kind }) => kind === "reference"));
      assert.equal(staging.moments.length, momentsBefore);
      assert.equal(staging.durations.length, durationsBefore);
    });
  });
});
