import type { IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { cutStaged } from "../internal/test/cutStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsContactReading } from "./AutoMovieKinematicsContactReading";

describe("Contacts of a phase", (): void => {
  const ask = (keep: boolean): AutoMovieKinematicsContactReading.IProps => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...EXCAVATOR_DIGS_STAGING,
      statements: EXCAVATOR_DIGS_STAGING.statements.filter((statement) => statement.type === "instant" || (keep && statement.type === "relation")),
    }));
    return { staging, schedule: cutStaged(staging, 6), pieces: [], bodies: Int32Array.of(1), phase: 0 };
  };

  test("a machine stands on both tracks before its own place is known", (): void => {
    const contacts = acceptStaged(AutoMovieKinematicsContactReading.read(ask(true)));
    assert.equal(contacts.length, 2);
    const corners = contacts.flatMap(({ at }) => at.corners);
    for (const corner of corners) assert.ok(Math.abs(corner.y) < 1e-9);
    // Half the width over both tracks is 1.25 metres.
    assert.ok(Math.abs(Math.max(...corners.map(({ x }) => x)) - 1.25) < 1e-9);
    assert.ok(Math.abs(Math.min(...corners.map(({ x }) => x)) + 1.25) < 1e-9);
    for (const { at, moves } of contacts) {
      assert.ok(at.normal !== null && Math.abs(at.normal.y - 1) < 1e-9);
      assert.ok(at.friction !== null && at.friction > 0);
      assert.equal(moves, null);
    }
  });

  test("bodies that are borne together press on nothing between them", (): void => {
    assert.deepEqual(acceptStaged(AutoMovieKinematicsContactReading.read({ ...ask(true), bodies: Int32Array.of(0, 1) })), []);
  });

  test("a flight has no contact and is no error", (): void => {
    assert.deepEqual(acceptStaged(AutoMovieKinematicsContactReading.read(ask(false))), []);
  });
});
