import type { IAutoMovieInstantReference, IAutoMovieResolvedStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { stageSixLegged } from "../internal/test/stageSixLegged";
import { atMoment } from "../internal/test/trial/atMoment";
import { createDrive } from "../internal/test/trial/createDrive";
import { goalOnPlace } from "../internal/test/trial/goalOnPlace";
import { onBody } from "../internal/test/trial/onBody";
import { timeStaging } from "../internal/test/trial/timeStaging";
import { AutoMovieKinematicsStagingNaming } from "./AutoMovieKinematicsStagingNaming";

describe("AutoMovieKinematicsStagingNaming", (): void => {
  test("a relation names the cart and its crate in body order even with the crate first", () => {
    const { staging } = timeStaging(createDrive([{
      type: "relation", id: "rides", meet: "frames",
      during: { type: "interval", from: atMoment("begin"), to: atMoment("end") },
      a: onBody("crate", "under"), b: onBody("cart", "top"), hold: {},
    }]));
    const relation = staging.statements.find(({ statement }) => statement.id === "rides")!;
    assert.deepEqual(AutoMovieKinematicsStagingNaming.bodiesOfStatement(staging.statements, relation), [0, 1]);
  });

  test("names addresses, moments, durations, loose requests, statement bodies, and cycles deterministically across unrelated stagings", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const staging = acceptStaged(readStaged(declared));
      const moments = AutoMovieKinematicsStagingNaming.nameMoments(staging);
      assert.equal(moments.length, staging.moments.length);
      // Every moment gets a unique stable name.
      assert.equal(new Set(moments).size, moments.length);
      assert.deepEqual(AutoMovieKinematicsStagingNaming.nameMoments(staging), moments);

      const durations = AutoMovieKinematicsStagingNaming.nameDurations(staging, moments);
      assert.equal(durations.length, staging.durations.length);
      assert.equal(new Set(durations).size, durations.length);
      assert.deepEqual(AutoMovieKinematicsStagingNaming.nameDurations(staging, moments), durations);

      // nameAddress handles null directly as "null" and concrete statement addresses stably across edit/restore.
      assert.equal(AutoMovieKinematicsStagingNaming.nameAddress(null), "null");
      const firstAddr = staging.statements[0]!.address;
      const addrKey = AutoMovieKinematicsStagingNaming.nameAddress(firstAddr);
      assert.ok(addrKey.length > 0);
      assert.notEqual(AutoMovieKinematicsStagingNaming.nameAddress({ ...firstAddr, passes: [1] }), addrKey);
      assert.equal(AutoMovieKinematicsStagingNaming.nameAddress(firstAddr), addrKey);

      // bodiesOfStatement returns unique ascending body numbers for every resolved statement.
      for (const stmt of staging.statements) {
        const bodies = AutoMovieKinematicsStagingNaming.bodiesOfStatement(staging.statements, stmt);
        for (let i = 1; i < bodies.length; ++i)
          assert.ok(bodies[i - 1]! < bodies[i]!);
      }

      // nameLoose & bodiesOfRequest return deterministic sorted keys/body indices.
      const req = {
        members: [
          { part: { body: 1, link: 0, loose: null }, from: 0, to: 1 },
          { part: { body: 0, link: 0, loose: null }, from: 0, to: 1 },
        ],
        leaders: Int32Array.of(1, 0),
      };
      const looseKeyA = AutoMovieKinematicsStagingNaming.nameLoose(staging, req);
      const looseKeyB = AutoMovieKinematicsStagingNaming.nameLoose(staging, {
        members: [
          { part: { body: 0, link: 0, loose: null }, from: 0, to: 1 },
          { part: { body: 1, link: 0, loose: null }, from: 0, to: 1 },
        ],
      });
      assert.equal(looseKeyA, looseKeyB);
      assert.deepEqual(AutoMovieKinematicsStagingNaming.bodiesOfRequest(req), Int32Array.of(0, 1));
    }

    // cycleAt finds a nested cycle and returns null for non-cycles or missing addresses.
    const cycleStmt: IAutoMovieStagingStatement = {
      type: "cycle",
      id: "gait",
      from: { type: "instant", id: "start" },
      until: { type: "passes", count: 2 },
      period: { prefers: 1 },
      members: [{ phase: 0, statements: [{ type: "instant", id: "step" }] }],
    };
    const second = { ...cycleStmt, until: { type: "passes" as const, count: 3 } };
    const choice: IAutoMovieStagingStatement = {
      type: "choice", id: "choose", at: { type: "instant", id: "start" },
      groups: [{ id: "left", statements: [cycleStmt] }, { id: "right", statements: [second] }],
    };
    for (const [side, expected] of [["left", cycleStmt], ["right", second], ["missing", null]] as const)
      assert.equal(AutoMovieKinematicsStagingNaming.cycleAt([choice], { path: ["choose", side, "gait"], passes: [] }), expected);
    const grouped: readonly IAutoMovieStagingStatement[] = [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "group", id: "outer", statements: [cycleStmt] },
    ];
    const resolvedSix = acceptStaged(readStaged(stageSixLegged(grouped)));
    assert.ok(resolvedSix.statements.length >= 2);
    const found = AutoMovieKinematicsStagingNaming.cycleAt(grouped, { path: ["outer", "gait"], passes: [] });
    assert.equal(found?.id, "gait");
    assert.equal(AutoMovieKinematicsStagingNaming.cycleAt(grouped, { path: ["start"], passes: [] }), null);
    assert.equal(AutoMovieKinematicsStagingNaming.cycleAt(grouped, { path: ["outer", "missing"], passes: [] }), null);
  });
});

/** The box goes to places, each at its own moment. */
const goes = (...at: readonly (readonly [string, IAutoMovieInstantReference])[]) =>
  timeStaging(createDrive(at.map(([id, moment]) => goalOnPlace(id, moment, onBody("box"), { x: 1, y: 0, z: 1 }))));

const shared: IAutoMovieInstantReference = { type: "between", from: atMoment("half"), to: atMoment("end"), share: 0.5 };
const numberOf = ({ statements }: IAutoMovieResolvedStaging, id: string): number => statements.find(({ address }) => address.path[0] === id)!.from;

describe("The names of moments and durations", (): void => {
  const few = goes(["last", atMoment("half", 0.5)], ["shared", shared]).staging;
  const more = goes(["first", atMoment("half", 0.25)], ["last", atMoment("half", 0.5)], ["shared", shared]).staging;

  test("each has one of its own, also at an offset and at a share", (): void => {
    for (const staging of [few, more]) {
      const keys = AutoMovieKinematicsStagingNaming.nameMoments(staging);
      assert.equal(new Set(keys).size, staging.moments.length);
      assert.equal(new Set(AutoMovieKinematicsStagingNaming.nameDurations(staging, keys)).size, staging.durations.length);
    }
  });

  test("another reading has the same name for the same moment", (): void => {
    assert.notEqual(numberOf(few, "last"), numberOf(more, "last"));
    for (const id of ["last", "shared"]) assert.equal(AutoMovieKinematicsStagingNaming.nameMoments(few)[numberOf(few, id)], AutoMovieKinematicsStagingNaming.nameMoments(more)[numberOf(more, id)]);
  });
});
