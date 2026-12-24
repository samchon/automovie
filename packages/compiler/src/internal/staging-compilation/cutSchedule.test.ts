import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";

/** The crate rests on the cart between two moments. */
const rests = (id: string, from: string, to: string): IAutoMovieStagingStatement =>
  meetAt(id, spanOf(atMoment(from), atMoment(to)), onBody("cart", "top"), onBody("crate", "under"));

/** What is told, by kind and place, and the type of each statement that is played. */
const cut = (added: readonly IAutoMovieStagingStatement[]) =>
  withTimed(createDrive(added), ({ staging, schedule, told }) => ({
    told: told.map(({ kind, segments }) => [kind, segments.join(".")] as const),
    types: staging.statements.slice(-added.length).map(({ statement }) => statement.type),
    borders: schedule.phases.map(({ interval }) => interval.start),
  }));

describe("Statements that stand against each other at their seconds", (): void => {
  test("a gap between two holders is told once at the later one, and both are played", (): void => {
    const { told, types, borders } = cut([momentAt("later", 3), rests("first", "begin", "half"), rests("second", "later", "end")]);
    assert.deepEqual(told, [["missing", "statements.6"]]);
    assert.deepEqual(types, ["instant", "relation", "relation"]);
    assert.deepEqual(borders, [0, 2, 3]);
  });

  test("holders that share their moment leave nothing to tell", (): void => {
    assert.deepEqual(cut([rests("first", "begin", "half"), rests("second", "half", "end")]).told, []);
  });

  test("a statement whose end comes before its begin is left out, and the others are played", (): void => {
    const { told, types } = cut([momentAt("later", 3), rests("whole", "begin", "end"), rests("back", "later", "half")]);
    assert.ok(told.some(([kind, place]) => kind === "conflict" && place === "statements.6"), JSON.stringify(told));
    assert.deepEqual(types, ["instant", "relation", "instant"]);
  });
});
