import type { IAutoMovieResolvedStaging, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";

describe("What a statement reads", (): void => {
  const reads = (staging: IAutoMovieStaging, id: string): AutoMovieKinematicsStatementReads.IReads => {
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(staging));
    const statement: number = read.statements.findIndex((one) => one.address.path.at(-1) === id);
    return acceptStaged(AutoMovieKinematicsStatementReads.find({ staging: read, statement }));
  };

  test("a contact reads the chain above it and the root", (): void => {
    const [, person] = reads(PERSON_LIFTS_STAGING, "left-stands").unknowns;
    assert.equal(person?.root, true);
    assert.equal(person?.coordinates.length, 7);
    const horse = reads(HORSE_TROTS_STAGING, "hind-left-bears").unknowns.find((one) => one.body === 1);
    assert.equal(horse?.coordinates.length, 3);
    const other = reads(HORSE_TROTS_STAGING, "fore-left-bears").unknowns.find((one) => one.body === 1);
    assert.equal(other?.coordinates.length, 7);
  });

  test("two frames of one body leave out what carries both", (): void => {
    const found = reads(EXCAVATOR_DIGS_STAGING, "draws").unknowns;
    assert.equal(found.length, 1);
    assert.equal(found[0]?.root, false);
    assert.equal(found[0]?.coordinates.length, 3);
  });

  test("a common centre of mass reads every coordinate of every body", (): void => {
    const found = reads(PERSON_LIFTS_STAGING, "stands").unknowns;
    assert.deepEqual(found.map((one) => [one.body, one.root, one.coordinates.length]), [[1, true, 18], [2, true, 0]]);
  });

  test("a direction kept from a moment reads that moment", (): void => {
    const { moments } = reads(PERSON_LIFTS_STAGING, "holds");
    assert.ok(moments.length >= 2);
  });
});
