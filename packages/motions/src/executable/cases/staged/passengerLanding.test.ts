import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { sum } from "../../../internal/statement/sum";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertEventOrder } from "../../../internal/test/staging/assertEventOrder";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRelationWindow } from "../../../internal/test/staging/assertRelationWindow";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionTravel } from "../../../primitives/passage/AutoMovieMotionTravel";
import { passengerLanding } from "./passengerLanding";

useStageCompiler();

test.each([
  { lastStep: undefined, advance: 0, down: 1, land: 1.9, settled: 2.7 },
  { lastStep: sum(0.9, 0.9), advance: 1.8, down: 2, land: 2.9, settled: 3.7 },
])("the passenger stands on both feet after being carried $advance m", ({ lastStep, advance, down, land, settled }) => {
  // Drive the passenger's root through the descent in place of a second articulated body.
  const passenger = placeAthlete("b", "f-small", "feet");
  const start = passenger.start!;
  const played = playActs({
    bodies: [{
      ...passenger, fixed: true,
      start: { ...start, place: { ...start.place, rotation: rotatedBy("y", 180) } },
    }],
    statements: [
      AutoMovieMotionTravel.go({
        id: "ride", from: STAGE_START, body: "b", frame: onPart("b"), faces: "keyed", lasts: null,
        marks: [
          { at: 0, velocity: ORIGIN }, { at: down, z: -advance, y: 0.12, velocity: ORIGIN },
          { at: land, z: -advance, velocity: ORIGIN },
        ],
      }),
      after("lower", STAGE_START, down),
      ...passengerLanding("b", at("lower"), 0.9, lastStep),
    ],
  });
  assertEventOrder(played, ["lands/begin", "lands/arrival", "settled"]);
  for (const [name, second] of [
    ["lands/begin", down], ["lands/arrival", land], ["lands/end", land],
    ["stands again/contact", land], ["settled", settled],
  ] as const) assertNear(played.second(name), second, name, 1e-9);
  assertNear(played.motion.interval.end, settled, "standing lasts to the end", 1e-9);
  const goal = played.report.statements.find(({ statement }) => statement.path.join("/") === "lands/way/arrives");
  assert.ok(goal?.wish);
  assert.deepEqual(goal.answers.map(({ part }) => part), ["x", "y", "z", "turnX", "turnY", "turnZ"]);
  for (const { interval, outcome } of goal.answers) {
    assertNear(interval.start, land, "landing", 1e-9);
    assert.equal(interval.end, interval.start);
    assert.equal(outcome.type, "met");
  }
  const initial = played.frame("b", null, 0).position;
  assertNear(played.frame("b", null, down).position.y - initial.y, 0.12, "raised hips", 0.001);
  const touch = played.second("lands/arrival");
  for (const [index, part] of ["leftHeel", "leftToePads", "rightHeel", "rightToePads", null].entries()) {
    if (part !== null) assertRelationWindow(played, "stands again/way/bears" + index, land, settled);
    const mark = played.frame("b", part, 0).position;
    for (const [second, side] of [
      [touch, "left"], [touch, "right"], [touch + 0.4, "right"], [played.motion.interval.end, "left"],
    ] as const) {
      const point = played.frame("b", part, second, side).position;
      assertNear(distanceOf(point, { ...mark, z: mark.z + advance }), 0, (part ?? "hips") + " at " + second, 0.001);
    }
  }
});
