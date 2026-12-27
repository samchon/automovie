import type { IAutoMovieResolvedSpan, IAutoMovieRigFreedom } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { ISolvedKnot } from "./ISolvedKnot";
import { prepareJointReach } from "./prepareJointReach";

function prepare(freedom: Partial<IAutoMovieRigFreedom>) {
  const rig = drawChain("arm", [{ length: 1, freedom }]);
  const timed = timeStaging({
    ...TRIAL_SETTING,
    id: "travel",
    end: atMoment("end"),
    bodies: [placeBody("arm", rig)],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const interval = { start: 0, end: 1 };
  const span: IAutoMovieResolvedSpan = {
    interval, violated: interval, worst: 0, violations: new Int32Array(), statements: new Int32Array(),
    seconds: Float64Array.of(0, 1), unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
  };
  return prepareJointReach(timed, span);
}

function turned(second: number, value: number): ISolvedKnot {
  const still = { x: 0, y: 0, z: 0 };
  return {
    second, asked: [], parts: [],
    pose: { bodies: [{
      body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(value), rates: Float64Array.of(0),
      velocity: { linear: still, angular: still },
    }] },
  };
}

test("a joint can reach both neighbours at its speed but cannot bridge a wider gap", () => {
  const travel = prepare({ speed: 20 });
  assert.ok(travel);
  const left = turned(0, -10);
  const right = turned(1, 10);
  assert.deepEqual(travel.between(0.25, left, right), {
    from: left.pose, over: 0.25, other: { from: right.pose, over: 0.75 }, jointsOnly: true,
  });
  assert.deepEqual(travel.unreachable([left, turned(0.25, -5), right]), []);
  assert.deepEqual(travel.unreachable([left, turned(0.25, -4.99), right]), [
    { body: 0, part: "joint-1", start: 0, end: 0.25 },
  ]);
  const absent = { ...left, pose: { bodies: [] } };
  assert.deepEqual(travel.between(0.25, absent, right), { from: right.pose, over: 0.75, jointsOnly: true });
  assert.deepEqual(travel.unreachable([absent, right]), []);
});

test("a joint without a speed or with a periodic turn cannot prove a gap", () => {
  assert.equal(prepare({}), null);
  assert.equal(prepare({ speed: 20, range: { least: -180, most: 180 } }), null);
});
