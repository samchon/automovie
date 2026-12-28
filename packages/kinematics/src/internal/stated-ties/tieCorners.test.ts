import type { IAutoMovieStagingCoupling, IAutoMovieStagingCouplingMember } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { createContext } from "../motion-measuring/createContext";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { playStated } from "../test/playStated";
import { tieCorners } from "./tieCorners";

const wheel = drawChain("wheel", [{ length: 0.5 }]);
const turnOf = (body: string): IAutoMovieStagingCouplingMember => ({ type: "coordinate", coordinate: { body, of: "joint-1" } });
const drive = turnOf("drive");
const driven = turnOf("driven");
const table = (corner: number): IAutoMovieStagingCoupling["tie"] =>
  ({ type: "table", leader: drive, follower: driven, rows: [{ leader: -10, follower: 0 }, { leader: corner, follower: 0 }, { leader: corner + 100, follower: 100 }] });

/** The seconds around the corners of a tie whose leader turns as a polynomial of the time tells, between 0 and 2 s. */
const cornersOf = (tie: IAutoMovieStagingCoupling["tie"], turns: readonly number[], worst: number = 1.2, apart = 0): readonly number[] => {
  const { staging, schedule, motion, numberOf } = playStated({
    end: 2,
    bodies: [{ id: "drive", rig: wheel, fixed: true, values: { "joint-1": turns } }, { id: "driven", rig: wheel, fixed: true }],
    statements: [{ type: "coupling", id: "tied", during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, tie }],
  });
  return tieCorners({
    staging, schedule, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), pieces: createContext({ staging, schedule, motion }, null).pieces,
  }, numberOf("tied"), { start: 0, end: 2 }, worst, apart);
};
const assertSeconds = (seen: readonly number[], wanted: readonly number[]): void => {
  assert.equal(seen.length, wanted.length, seen.join(", "));
  wanted.forEach((second, index) => assert.ok(Math.abs(seen[index]! - second) < 1e-6, seen.join(", ")));
};

test("what follows a table goes around its corner where the leader passes it", (): void => {
  // The follower sets off at 40 degrees per second at 1 s. It may miss 0.1 degrees, and a cubic over 0.01 s misses 40 * 0.01 / 8.
  const around = [0.995, 1.005];
  assertSeconds(cornersOf(table(40), [0, 40]), around);
  // It is the same corner at the worst second itself, and on the way back.
  assertSeconds(cornersOf(table(40), [0, 40], 1), around);
  assertSeconds(cornersOf(table(40), [80, -40]), around);
  // A sum that reads the same table of the leader has it too.
  assertSeconds(cornersOf({
    type: "sum", range: { least: 0, most: 0 },
    terms: [{ coordinate: drive, factor: 1, table: { rows: [{ at: -10, value: 0 }, { at: 40, value: 0 }, { at: 140, value: 100 }] } }, { coordinate: driven, factor: -1 }],
  }, [0, 40]), around);
});

test("a clamped row keeps both sides when a span needs more space between solves", () => {
  const clamped = {
    type: "table", leader: drive, follower: driven,
    rows: [{ leader: 40, follower: 0 }, { leader: 140, follower: 100 }],
  } as const;
  // At 40 deg/s a symmetric interval of 0.016 s misses by 0.08 degrees.
  // Keeping just one side would leave the turn in a much longer cubic.
  for (const path of [[0, 40], [80, -40]]) {
    const pair = cornersOf(clamped, path, 1.1, 0.016);
    assertSeconds(pair, [0.992, 1.008]);
    assert.ok(pair[1]! - pair[0]! >= 0.016);
    assertSeconds(cornersOf(clamped, path, 1.1, 0.002), [0.995, 1.005]);
  }
});

test("what stands at a corner at an end of the time with the rate of its other side turns into its own beside it", (): void => {
  // The follower stands still at 0 s, where the table asks for 40 degrees per second. A cubic over 27 / 8 / 400 s misses half of 0.1 degrees.
  assertSeconds(cornersOf(table(40), [40, 40]), [27 / 3200]);
  assertSeconds(cornersOf(table(40), [120, -40]), [2 - 27 / 3200]);
});

test("a corner that is not passed, that a cubic can follow or that no table has asks for nothing", (): void => {
  assertSeconds(cornersOf(table(90), [0, 40]), []);
  // It comes to 80 degrees at the end of the time and does not pass them.
  assertSeconds(cornersOf(table(80), [0, 40]), []);
  // A leader at 0.3 degrees per second passes 0.3 degrees at 1 s, and a cubic over 2 s misses 0.3 * 2 / 8 there.
  assertSeconds(cornersOf(table(0.3), [0, 0.3]), []);
  assertSeconds(cornersOf({ type: "sum", terms: [{ coordinate: drive, factor: 1 }, { coordinate: driven, factor: -1 }], range: { least: 0, most: 0 } }, [0, 40]), []);
});
