import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { createContext } from "../motion-measuring/createContext";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { drawChain } from "../test/drawChain";
import { playStated } from "../test/playStated";
import { followTies } from "./followTies";
import { tiedAt } from "./tiedAt";

/** A nut on a bolt, tied by the pitch of their thread, so that their turn is counted from picture to picture. */
function thread() {
  const rig = drawChain("wheel", [{ length: 0.5 }]);
  const open = { type: "open" } as const;
  const { staging, schedule, motion, numberOf } = playStated({
    end: 2,
    bodies: [{ id: "bolt", rig, fixed: true }, { id: "nut", rig, fixed: true }],
    statements: [
      {
        type: "relation", id: "threaded", during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, meet: "frames",
        a: { type: "body", body: "bolt" }, b: { type: "body", body: "nut" }, hold: { y: open, turnY: open },
      },
      {
        type: "coupling", id: "tied", during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
        tie: {
          type: "sum", range: { least: 0, most: 0 },
          terms: (["y", "turnY"] as const).map((direction, index) => ({ coordinate: { type: "direction", relation: "threaded", direction }, factor: index === 0 ? 1 : -0.01 / 360 })),
        },
      },
    ],
  });
  const own: readonly IAutoMovieResolvedPieces[] = createContext({ staging, schedule, motion }, null).pieces;
  let read: number = 0;
  // Each reading of a pose looks at the time of the pieces.
  const pieces = own.map((piece): IAutoMovieResolvedPieces => ({ ...piece, get interval() { ++read; return piece.interval; } }));
  const timed = { passes: bindPasses(), staging, schedule, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), tracks: [] };
  return { timed, pieces, active: Int32Array.of(numberOf("threaded"), numberOf("tied")), count: () => read };
}

test("many seconds of one movement read its history once and remember what each alone does", (): void => {
  const { timed, pieces, active, count } = thread();
  const seconds: readonly number[] = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const alone = seconds.map((second) => tiedAt(timed, pieces, active, second, "left"));
  const before: number = count();
  const ties = followTies(timed, pieces, 2);
  const together = seconds.map((second) => tiedAt(timed, pieces, active, second, "left", ties));
  assert.deepEqual(together, alone);
  assert.ok(alone.every((tied) => tied.length === 1));
  // Alone they read 2 + 4 + ... + 16 quarters of the way, which are 36 eighths of it, and together 8.
  const shared: number = count() - before;
  assert.ok(shared < before / 3, `${shared} readings together and ${before} alone`);
});

test("a tie of a changed staging or behind the last second is followed for itself", (): void => {
  const { timed, pieces, active } = thread();
  const ties = followTies(timed, pieces, 1);
  const other = { ...timed, staging: { ...timed.staging } };
  assert.deepEqual(tiedAt(timed, pieces, active, 2, "left", ties), tiedAt(timed, pieces, active, 2, "left"));
  assert.deepEqual(tiedAt(other, pieces, active, 0.5, "left", ties), tiedAt(timed, pieces, active, 0.5, "left"));
});
