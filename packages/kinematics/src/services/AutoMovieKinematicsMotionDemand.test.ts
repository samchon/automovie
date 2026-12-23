import type { IAutoMovieResolvedStaging, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsMotionDemand } from "./AutoMovieKinematicsMotionDemand";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";

describe("What is read of a motion", (): void => {
  const trace = (declared: IAutoMovieStaging, outputs: readonly AutoMovieKinematicsMotionDemand.IOutput[] | null): AutoMovieKinematicsMotionDemand.IDemand => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    return acceptStaged(AutoMovieKinematicsMotionDemand.trace({ staging, reads, outputs }));
  };

  test("without an output everything is needed", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const { unknowns, unread } = trace(declared, null);
      assert.deepEqual([...new Set(unknowns.map((one) => one.unknown.body))].sort(), declared.bodies.map((_, index) => index));
      assert.equal(unread.length, 0);
    }
  });

  test("a held body needs what holds it", (): void => {
    const { unknowns } = trace(PERSON_LIFTS_STAGING, [{ body: 2, links: null, channels: null, from: 0, to: 1 }]);
    assert.ok(unknowns.some((one) => one.unknown.body === 1 && one.unknown.root));
  });

  test("nothing read needs nothing", (): void => {
    const { unknowns, unread } = trace(EXCAVATOR_DIGS_STAGING, []);
    assert.ok(unknowns.length === 0 && unread.length > 0);
  });
});
