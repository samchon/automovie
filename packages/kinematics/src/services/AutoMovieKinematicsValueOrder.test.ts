import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { cutStaged } from "../internal/test/cutStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsValueOrder } from "./AutoMovieKinematicsValueOrder";

describe("Order of kept values", (): void => {
  const order = (declared: IAutoMovieStaging): IAutoMovieStagingResult<readonly AutoMovieKinematicsValueOrder.IStep[]> => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    return AutoMovieKinematicsValueOrder.order({
      staging, schedule: cutStaged(staging, 6), reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
    });
  };

  test("a direction that is kept needs the moment it was taken at", (): void => {
    const [step, ...others] = acceptStaged(order(PERSON_LIFTS_STAGING));
    assert.equal(others.length, 0);
    assert.equal(step?.for.length, 1);
  });

  test("a staging that keeps nothing has no step", (): void => {
    assert.deepEqual(acceptStaged(order(EXCAVATOR_DIGS_STAGING)), []);
  });

  test("two frames that wait for each other are a conflict", (): void => {
    const at = { type: "instant" as const, id: "taken" };
    const goal = (id: string, body: string, frame: string, to: string, target: string): IAutoMovieStagingStatement => ({
      type: "goal", id, location: PERSON_LIFTS_STAGING.location, when: { type: "moment", at },
      aim: { type: "frame", in: { type: "held", frame: { type: "body", body: to, frame: target }, at }, frame: { type: "body", body, frame }, hold: {} },
    });
    const statements = [...PERSON_LIFTS_STAGING.statements, goal("one", "person", "palm", "crate", "handle"), goal("two", "crate", "handle", "person", "palm")];
    const errors = refuseStaged(order({ ...PERSON_LIFTS_STAGING, statements }));
    assert.equal(errors[0]?.kind, "conflict");
    for (const name of ["one", "two"]) assert.ok(errors[0]?.reason.includes(name));
  });
});
