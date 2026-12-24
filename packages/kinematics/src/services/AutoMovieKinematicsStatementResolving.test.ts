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

  test("an unknown name is refused with the name", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING));
    const [error] = refuseStaged(AutoMovieKinematicsStatementResolving.resolve({
      staging,
      statement: {
        type: "condition", id: "asks", location: EXCAVATOR_DIGS_STAGING.location, when: { type: "moment", at: { type: "instant", id: "start" } },
        that: { type: "within", measure: { type: "power", body: "nobody" }, within: { most: 1 } },
      },
    }));
    assert.match(error?.reason ?? "", /nobody/);
  });
});
