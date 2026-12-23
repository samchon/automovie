import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";

describe("Phases between changes", (): void => {
  /** Seconds for a staging whose instants are given by name; every other moment gets the end. */
  const seconds = (staging: IAutoMovieResolvedStaging, named: Readonly<Record<string, number>>, end: number): Float64Array =>
    Float64Array.from(staging.moments, (moment, index) => {
      if (index === 0) return 0;
      const name: string = moment.statement?.path.at(-1) ?? "";
      return moment.second ?? named[name] ?? end;
    });
  const cut = (staging: IAutoMovieResolvedStaging, named: Readonly<Record<string, number>>, end: number): IAutoMovieStagingResult<IAutoMovieResolvedSchedule> =>
    AutoMovieKinematicsPhaseCut.cut({ staging, seconds: seconds(staging, named, end), missed: [] });

  test("phases follow each other without a gap and differ in what holds", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const { phases } = acceptStaged(cut(staging, { taken: 1, lifted: 1.2, raised: 2 }, 3));
    assert.equal(phases[0]?.interval.start, 0);
    assert.equal(phases.at(-1)?.interval.end, 3);
    phases.slice(1).forEach((phase, index) => {
      assert.equal(phase.interval.start, phases[index]?.interval.end);
      assert.notDeepEqual([...phase.relations], [...(phases[index]?.relations ?? [])]);
    });
    assert.deepEqual(phases.map((phase) => phase.relations.length), [3, 4, 3]);
  });

  test("two moments within the tolerance make one cut", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const { phases } = acceptStaged(cut(staging, { taken: 1, lifted: 1.0004, raised: 2 }, 3));
    assert.equal(phases.length, 2);
  });

  test("a time without a contact is a phase of its own", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...EXCAVATOR_DIGS_STAGING,
      statements: EXCAVATOR_DIGS_STAGING.statements.map((statement): IAutoMovieStagingStatement =>
        statement.type === "relation"
          ? { ...statement, during: { type: "interval", from: { type: "instant", id: "turned" }, to: null } }
          : statement),
    }));
    const { phases } = acceptStaged(cut(staging, { dug: 7 }, 7));
    assert.deepEqual(phases.map((phase) => phase.relations.length), [0, 2]);
  });

  test("an interval that ends before it begins is refused", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    assert.ok(refuseStaged(cut(staging, { taken: 2, lifted: -1, raised: 3 }, 4)).length > 0);
  });
});
