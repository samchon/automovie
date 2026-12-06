import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { WALK_REACH_TWIST } from "./WALK_REACH_TWIST";
import { walkReachTurn } from "./walkReachTurn";

test("keeps the planned heading inside the gap between disjoint stance bands", () => {
  const feet = { left: foot(0), right: foot(100) };
  // The 45-degree twist bound leaves a gap from 45 to 55 degrees.
  for (const [planned, expected] of [[-10, 45], [50, 50], [100, 55]] as const) {
    const turned = walkReachTurn(planned, feet);
    assert.ok(Math.abs(turned.yaw - expected) < 1e-9);
    assert.equal(Math.abs(turned.pivots.left) + Math.abs(turned.pivots.right), 0);
  }
});

test("projects a wrapped heading to the shared short-arc stance band", () => {
  const feet = { left: foot(170), right: foot(-170) };
  // The overlap runs from 145 to 215 degrees across the heading seam.
  for (const [planned, expected] of [[117, 145], [175, 175], [-117, -145]] as const)
    assert.ok(Math.abs(walkReachTurn(planned, feet).yaw - expected) < 1e-9);
});

test("widens the allowed heading while the last stance claim fades", () => {
  const feet = { left: foot(0, 0.125), right: foot(0, 0.5) };
  // Half of one foot's claim doubles its heading allowance to 90 degrees.
  assert.ok(Math.abs(walkReachTurn(70, feet).yaw - 70) < 1e-9);
  assert.ok(Math.abs(walkReachTurn(100, feet).yaw - 90) < 1e-9);
});

test("keeps a heading within the twist and stops one past it at the twist", () => {
  const flat = foot(0);
  const past: number = WALK_REACH_TWIST + 20;
  assert.ok(Math.abs(walkReachTurn(10, { left: flat, right: flat }).yaw - 10) < 1e-9);
  assert.ok(
    Math.abs(walkReachTurn(past, { left: flat, right: flat }).yaw - WALK_REACH_TWIST) < 1e-9,
  );
  // With the right foot in mid-swing only the flat left one holds the pelvis.
  assert.ok(
    Math.abs(walkReachTurn(past, { left: flat, right: foot(0, 0.5) }).yaw - WALK_REACH_TWIST) <
      1e-9,
  );
});

test("lets a raised heel pivot the excess while a flat foot holds the twist", () => {
  const raised: IAutoMovieMotionHumanWalkFoot.IScheduled = {
    ...foot(0),
    placement: { ankle: { x: 0, y: 0.08, z: 0 }, rotation: HumanFootRotation(0, -30) },
  };
  const turned = walkReachTurn(WALK_REACH_TWIST + 20, { left: raised, right: foot(0) });
  assert.ok(Math.abs(turned.pivots.left - 20) < 1e-9);
  assert.ok(Math.abs(turned.pivots.right) < 1e-9);
  assert.ok(Math.abs(turned.yaw - WALK_REACH_TWIST) < 1e-9);
});

function foot(heading: number, swing?: number): IAutoMovieMotionHumanWalkFoot.IScheduled {
  const half: number = (heading * Math.PI) / 360;
  return {
    placement: {
      ankle: { x: 0, y: 0.08, z: 0 },
      rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
    },
    toes: 0,
    ...(swing === undefined ? {} : { swing: { u: swing, off: 0, on: 1 } }),
  };
}
