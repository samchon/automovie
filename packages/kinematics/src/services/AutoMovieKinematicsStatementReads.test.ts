import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";

describe("What a statement reads", (): void => {
  const find = (declared: IAutoMovieStaging): readonly [staging: IAutoMovieResolvedStaging, found: IAutoMovieResolvedReads] => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    return [staging, acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }))];
  };
  const reads = (declared: IAutoMovieStaging, id: string): IAutoMovieResolvedReads.IStatement => {
    const [staging, found] = find(declared);
    const read = found.statements[staging.statements.findIndex((one) => one.address.path.at(-1) === id)];
    assert.ok(read);
    return read;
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

  test("a direction kept from a moment is a value of that moment", (): void => {
    const { values } = reads(PERSON_LIFTS_STAGING, "holds");
    assert.deepEqual(values.map((value) => value.of), [{ type: "direction", direction: "turnY" }]);
  });

  test("a target on another body is read and does not move for the wish", (): void => {
    const declared: IAutoMovieStaging = {
      ...PERSON_LIFTS_STAGING,
      statements: [...PERSON_LIFTS_STAGING.statements, {
        type: "goal", id: "reaches", location: PERSON_LIFTS_STAGING.location, when: { type: "moment", at: { type: "instant", id: "start" } },
        aim: { type: "frame", in: { type: "body", body: "crate", frame: "handle" }, frame: { type: "body", body: "person", frame: "palm" }, hold: {} },
      }],
    };
    const { ends, unknowns, may } = reads(declared, "reaches");
    assert.deepEqual(ends.map((one) => [one.body, one.target]).sort(), [[1, false], [2, true]]);
    assert.ok(unknowns.some((one) => one.body === 2 && one.root));
    assert.deepEqual(may.map((one) => one.body), [1]);
  });

  test("both directions say the same", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const [staging, found] = find(declared);
      staging.bodies.forEach((body, number) => body.rig.coordinates.forEach((_, coordinate) => {
        const expected = found.statements.flatMap((one, statement) =>
          (one.unknowns.some((unknown) => unknown.body === number && unknown.coordinates.includes(coordinate)) ? [statement] : []));
        assert.deepEqual([...(found.bodies[number]?.coordinates[coordinate] ?? [])], expected);
      }));
    }
  });
});
