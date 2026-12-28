import type {
  IAutoMovieInstantReference,
  IAutoMovieNumberDrawn,
  IAutoMovieNumberTable,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingManner,
  IAutoMovieStagingNumber,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { refuseStaged } from "../test/refuseStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { resolveStatement } from "./resolveStatement";

/** From `least` without haste to `most` in full haste. */
const byHaste = (least: number, most: number): IAutoMovieNumberTable => ({
  type: "table", by: "haste", rows: [{ at: 0, value: least }, { at: 1, value: most }],
});

const DRAWN: IAutoMovieNumberDrawn = { type: "drawn", law: "even", mean: 0.5, deviation: 0.2, per: "occurrence" };

/** The haste of what is named, and the seed of its draws. */
const manner = (value: number, ...of: readonly string[]): IAutoMovieStagingManner => ({
  type: "manner", id: "manner", body: "box", during: spanOf(atMoment("begin")), of, values: [{ name: "haste", value }], seed: 7,
});

const after = (offset: IAutoMovieStagingNumber): IAutoMovieInstantReference => ({ type: "instant", id: "begin", offset });

const mark = (id: string, ...moments: readonly IAutoMovieInstantReference[]): IAutoMovieStagingStatement => ({
  type: "instant", id, bounds: moments.map((moment) => ({ after: moment, least: 0, most: 0 })),
});

const secondOf = ({ staging, schedule }: ITimed, id: string): number =>
  schedule.seconds[staging.statements.find(({ statement }) => statement.id === id)!.from]!;

const last = (added: readonly IAutoMovieStagingStatement[]): IAutoMovieResolvedStatement["statement"] =>
  acceptStaged(readStaged(createDrive(added))).statements.at(-1)!.statement;

describe("A number inside a moment", (): void => {
  test("follows the value of a manner as an offset, a share and a total", (): void => {
    const share: IAutoMovieInstantReference = {
      type: "between", from: atMoment("begin"), to: atMoment("half"), share: byHaste(0.2, 0.6), of: byHaste(1, 2),
    };
    for (const [haste, offset, part] of [[0, 0.4, 0.4], [0.5, 0.6, 2 * 0.4 / 1.5], [1, 0.8, 0.6]] as const)
      withTimed(createDrive([
        mark("late", after(byHaste(0.4, 0.8))), mark("part", share), manner(haste, "late", "part"),
      ]), (timed) => {
        near(secondOf(timed, "late"), offset, 1e-12, "seconds after the begin");
        near(secondOf(timed, "part"), part, 1e-12, "a share of two seconds");
      });
  });

  test("is drawn once for all fields that name the moment", (): void => {
    withTimed(createDrive([mark("late", after(DRAWN), after(DRAWN)), manner(0, "late")]), (timed) => {
      const second: number = secondOf(timed, "late");
      assert.ok(Math.abs(second - 0.5) <= 0.2 && second !== 0.5, `${second}`);
    });
  });

  test("is read from its table once, however many readers ask for the moment", (): void => {
    let reads: number = 0;
    const counted: IAutoMovieNumberTable = {
      ...byHaste(0.4, 0.8),
      get rows() {
        ++reads;
        return byHaste(0.4, 0.8).rows;
      },
    };
    const goal = (id: string): IAutoMovieStagingStatement => ({
      type: "goal", id, when: { type: "moment", at: { type: "edge", statement: "waits", side: "begin" } },
      aim: { type: "frame", frame: onBody("box"), in: TRIAL_WORLD },
    });
    acceptStaged(readStaged(createDrive([
      { type: "condition", id: "waits", when: { type: "moment", at: after(counted) }, that: { type: "active", statement: "drives" } },
      ...["a", "b", "c", "d"].map(goal), manner(0.5, "waits"),
    ])));
    assert.equal(reads, 1);
  });

  test("without a value is told at its own place and nothing beside it is", (): void => {
    const errors = refuseStaged(readStaged(createDrive([mark("late", after(byHaste(0.4, 0.8)))])));
    assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments]), [
      ["missing", ["statements", 4, "bounds", 0, "after", "offset", "by"]],
    ]);
  });

  test("leaves the moment open where the text alone tells the order", (): void => {
    const during = spanOf(after({ ...byHaste(0.1, 0.2), otherwise: 0.1 }));
    const { success, warnings } = readStaged(createDrive([
      mark("late", { type: "instant", id: "half", offset: byHaste(0.4, 0.8) }), { ...manner(0, "late"), during },
    ]));
    assert.ok(success);
    assert.deepEqual(warnings.map(({ kind, segments }) => [kind, segments]), [
      ["ambiguous", ["statements", 5, "during"]],
    ]);
  });

  test("names the same moment for a statement that is read later", (): void => {
    withTimed(createDrive([mark("late", after(byHaste(0.4, 0.8))), manner(0.5, "late")]), ({ staging, schedule }) => {
      const { value } = resolveStatement({
        staging,
        statement: { type: "condition", id: "asks", when: { type: "moment", at: after(0.6) }, that: { type: "active", statement: "drives" } },
      });
      near(schedule.seconds[value!.from]!, 0.6, 1e-12, "the moment that the table made");
    });
  });
});

describe("A number inside a frame, a rotation or a vector", (): void => {
  test("follows the value of a manner", (): void => {
    const push = last([manner(0.5, "push"), {
      type: "influence", id: "push", when: spanOf(atMoment("begin")),
      law: {
        type: "force", in: TRIAL_WORLD, force: { x: byHaste(2, 4), y: 1, z: 0 },
        at: {
          type: "delayed", seconds: byHaste(0.1, 0.3), frame: {
            type: "offset", from: onBody("box"),
            by: { ...TRIAL_ORIGIN, rotation: { x: 0, y: 0, z: 0, w: 1, turns: [{ axis: "y", degrees: byHaste(60, 120) }] } },
          },
        },
      },
    }]);
    assert.ok(push.type === "influence" && push.law.type === "force");
    const { force, at } = push.law;
    assert.deepEqual(force, { x: 3, y: 1, z: 0 });
    assert.ok(at.type === "delayed" && at.frame.type === "offset");
    near(at.seconds, 0.2, 1e-12, "seconds ago");
    near(at.frame.by.rotation.y, Math.SQRT1_2, 1e-12, "a quarter turn");
  });

  test("without a value is told at its own component", (): void => {
    const errors = refuseStaged(readStaged(createDrive([{
      type: "influence", id: "push", when: spanOf(atMoment("begin")),
      law: { type: "force", in: TRIAL_WORLD, at: onBody("box"), force: { x: byHaste(2, 4), y: 1, z: 0 } },
    }])));
    assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments]), [
      ["missing", ["statements", 4, "law", "force", "x", "by"]],
    ]);
  });
});
