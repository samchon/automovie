import type {
  IAutoMovieInstantReference,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingPredicate,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { stageCord } from "../internal/test/stageCord";
import { AutoMovieKinematicsStatementResolving } from "./AutoMovieKinematicsStatementResolving";

describe("One more statement", (): void => {
  test("a statement that is read alone equals the one that was read with all", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
      for (const statement of declared.statements.filter((one) => one.type === "condition")) {
        const alone: IAutoMovieResolvedStatement = acceptStaged(AutoMovieKinematicsStatementResolving.resolve({ staging, statement }));
        assert.deepEqual(alone, staging.statements.find((one) => one.address.path.at(-1) === statement.id));
      }
    }
  });

  test.each([8, 16])("one prepared reader reuses the staging across %i edited and restored questions", (count) => {
    for (const declaration of [PERSON_LIFTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const staging = acceptStaged(readStaged(declaration));
      let moments = 0;
      let durations = 0;
      const watched = {
        ...staging,
        get moments() { ++moments; return staging.moments; },
        get durations() { ++durations; return staging.durations; },
      };
      const ask = AutoMovieKinematicsStatementResolving.prepare(watched);
      assert.deepEqual([moments, durations], [0, 0]);
      const good = declaration.statements.find((one) => one.type === "condition")!;
      assert.ok(good);
      const answer = ask(good);
      assert.ok(answer.success);
      const setup = [moments, durations];
      assert.ok(moments > 0 && durations > 0);
      const unknown: IAutoMovieStagingStatement = {
        ...good, when: { type: "moment", at: { type: "instant", id: "absent" } },
      };
      for (let i = 0; i < count; ++i) {
        const statement: IAutoMovieStagingStatement = i % 2 ? good : unknown;
        const result = ask(statement);
        assert.equal(result.success, i % 2 === 1);
        assert.deepEqual(result, AutoMovieKinematicsStatementResolving.resolve({ staging, statement }));
      }
      assert.deepEqual(ask(good), answer);
      assert.deepEqual([moments, durations], setup);
    }
  });

  test.each([8, 16])("%i conditions on named instants need no derived edge owners", (count) => {
    const source = EXCAVATOR_DIGS_STAGING;
    const condition = source.statements.find((one) => one.type === "condition")!;
    const conditions = Array.from({ length: count }, (_, i) => ({ ...condition, id: "load" + i }));
    const staging = acceptStaged(readStaged({
      ...source, statements: [...source.statements.filter((one) => one.type === "instant"), ...conditions],
    }));
    let cuts = 0;
    const ask = AutoMovieKinematicsStatementResolving.prepare({
      ...staging, statements: staging.statements.map((one) => ({
        ...one, get cuts() { ++cuts; return one.cuts; },
      })),
    });
    for (const i of [0, count - 1, 0])
      assert.deepEqual(acceptStaged(ask(conditions[i]!)), staging.statements.find(
        (one) => one.address.path.at(-1) === conditions[i]!.id,
      ));
    assert.equal(cuts, 0);
  });

  test("a point of a cord and the end of what was called off are found again", (): void => {
    const { location } = EXCAVATOR_DIGS_STAGING;
    const at = (id: string): IAutoMovieInstantReference => ({ type: "instant", id });
    const reach = (body: string, frame: string): IAutoMovieStagingPredicate =>
      ({ type: "within", measure: { type: "distance", from: { type: "world" }, to: { type: "body", body, frame } }, within: { most: 9 } });
    const later: Extract<IAutoMovieStagingStatement, { readonly type: "condition" }> = {
      type: "condition", id: "later", location, that: reach("line", "end"), when: { type: "moment", at: { type: "edge", statement: "all/asks", side: "end" } },
    };
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageCord([
      { type: "instant", id: "start", location, at: { type: "second", second: 0 } },
      { type: "instant", id: "stop", location, bounds: [{ after: at("start"), least: 1, most: 2 }] },
      { type: "instant", id: "late", location, bounds: [{ after: at("start"), least: 3 }] },
      {
        type: "group", id: "all", location, until: at("stop"),
        statements: [{ type: "condition", id: "asks", location, that: reach("walker", "hub"), when: { type: "interval", from: at("start"), to: at("late") } }],
      },
      later,
    ])));
    const read: IAutoMovieResolvedStatement = staging.statements.find(({ address }) => address.path[0] === "later")!;
    assert.deepEqual(read.frames.map(({ type }) => type), ["fixed", "loose"]);
    assert.notEqual(read.from, staging.statements.find(({ address }) => address.path[0] === "late")!.from);
    assert.deepEqual(acceptStaged(AutoMovieKinematicsStatementResolving.resolve({ staging, statement: later })), read);
  });

  test("an unknown name is told with the name", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING));
    const [error] = refuseStaged(AutoMovieKinematicsStatementResolving.resolve({
      staging,
      statement: {
        type: "condition", id: "asks", when: { type: "moment", at: { type: "instant", id: "start" } },
        that: { type: "within", measure: { type: "power", body: "nobody" }, within: { most: 1 } },
      },
    }));
    assert.match(error?.reason ?? "", /nobody/);
  });
});
