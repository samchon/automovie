import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { acceptStaged } from "../test/acceptStaged";
import { partArm } from "../test/partArm";
import { movementParts } from "./movementParts";
import { prepareWayCurves } from "./prepareWayCurves";

describe("The parts of the movement of a link that comes off", (): void => {
  const INTERVAL = { start: 0, end: 1 };

  test.each([[2, 0], [0, 2], [2, 3]])("with the body at %d m/s and the link at %d m/s it rests only while what carries it does", (root, link) => {
    const { staging, schedule, pieces, goal } = partArm(root, link);
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const parts = movementParts(
      { staging, schedule, reads, pieces, masses: [], clearances: [], wanted: [], interval: INTERVAL, last: null },
      goal, goal.frames, [], [], INTERVAL,
    );
    assert.deepEqual(parts, [
      { start: 0, end: 0.5, still: root === 0 },
      { start: 0.5, end: 1, still: link === 0 },
    ]);
  });

  test("its curves are those of the body up to there, its own from there on, and both over a time with the parting", (): void => {
    const { staging, pieces, frame } = partArm(2, 3);
    const curvesOver = prepareWayCurves(staging, pieces, [frame]);
    const { place, attitude, parted } = pieces[0]!;
    const own = parted![0]!;
    assert.deepEqual(curvesOver(null, { start: 0, end: 0.5 }), [place, attitude, null]);
    assert.deepEqual(curvesOver(null, { start: 0.5, end: 1 }), [own.place, own.attitude]);
    assert.deepEqual(curvesOver(null, INTERVAL), [place, attitude, own.place, own.attitude, null]);
  });
});
