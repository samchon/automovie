import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";

describe("Reading of a staging", (): void => {
  const stagings: readonly IAutoMovieStaging[] = [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING];

  test("three stagings of unlike rigs are read without a name left", (): void => {
    for (const staging of stagings) {
      const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(staging));
      assert.deepEqual(read.bodies.map((body) => body.id), staging.bodies.map((body) => body.id));
      for (const statement of read.statements) {
        assert.ok(statement.from < read.moments.length && statement.to < read.moments.length);
        for (const moment of statement.moments) assert.ok(moment >= 0 && moment < read.moments.length);
      }
      assert.deepEqual(read.moments.slice(0, 2).map((moment) => moment.side), ["begin", "end"]);
    }
  });

  test("a wish without a rank gets the one of its kind", (): void => {
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const rank = (id: string): number | null | undefined =>
      read.statements.find((statement) => statement.address.path.at(-1) === id)?.rank;
    assert.equal(rank("holds"), 100);
    assert.equal(rank("high"), 1000);
    assert.equal(rank("stands"), null);
  });

  test("a stated rank replaces the default", (): void => {
    const statements = PERSON_LIFTS_STAGING.statements.map((statement): IAutoMovieStagingStatement =>
      statement.type === "goal" ? { ...statement, rank: 250 } : statement);
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged({ ...PERSON_LIFTS_STAGING, statements }));
    assert.equal(read.statements.find((statement) => statement.address.path.at(-1) === "high")?.rank, 250);
  });

  test("each pass of a cycle has its own moments", (): void => {
    const statements = HORSE_TROTS_STAGING.statements.map((statement): IAutoMovieStagingStatement =>
      statement.type === "cycle" ? { ...statement, until: { type: "passes", count: 3 } } : statement);
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged({ ...HORSE_TROTS_STAGING, statements }));
    const bears = read.statements.filter((statement) => statement.address.path.at(-1) === "hind-left-bears");
    assert.deepEqual(bears.map((statement) => statement.address.passes), [[0], [1], [2]]);
    assert.equal(new Set(bears.map((statement) => statement.from)).size, 3);
  });

  test("a share of several joints becomes all of its coordinates", (): void => {
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(HORSE_TROTS_STAGING));
    const [use] = read.statements.find((statement) => statement.address.path.at(-1) === "nod")?.coordinates ?? [];
    assert.equal(use?.coordinates.length, 2);
    assert.deepEqual([...(use?.shares ?? [])], [0.6, 0.4]);
  });

  test("unknown names are all reported in the author's order", (): void => {
    const statements = EXCAVATOR_DIGS_STAGING.statements.map((statement): IAutoMovieStagingStatement => {
      if (statement.type === "relation") return { ...statement, b: { type: "body", body: "excavator", frame: "no-site" } };
      if (statement.type === "condition")
        return { ...statement, that: { type: "within", measure: { type: "power", body: "nobody" }, within: { most: 1 } } };
      return statement;
    });
    const reasons: readonly string[] = refuseStaged(readStaged({ ...EXCAVATOR_DIGS_STAGING, statements })).map((error) => error.reason);
    assert.equal(reasons.length, 3);
    assert.match(reasons[0] ?? "", /no-site/);
    assert.match(reasons[2] ?? "", /nobody/);
  });

  test("a body that nothing places is refused", (): void => {
    const bodies = PERSON_LIFTS_STAGING.bodies.map(({ start, ...body }) => (body.id === "person" || !start ? body : { ...body, start }));
    const statements = PERSON_LIFTS_STAGING.statements.filter((statement) => statement.type === "instant");
    const errors = refuseStaged(readStaged({ ...PERSON_LIFTS_STAGING, bodies, statements }));
    assert.ok(errors.some((error) => error.kind === "missing" && error.reason.includes("person")));
  });
});
