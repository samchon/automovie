import type { IAutoMovieResolvedStaging, IAutoMovieResolvedStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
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
