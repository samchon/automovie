import type { IAutoMovieMotionHumanBody, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_MOTION_AUDIT_LIMITS } from "../human-motion-verdict/HUMAN_MOTION_AUDIT_LIMITS";
import { prepareJumpLanding } from "./prepareJumpLanding";
import { prepareJumpTouchdownRotation } from "./prepareJumpTouchdownRotation";

function aboutX(radians: number): IAutoMovieQuaternion {
  return { x: Math.sin(radians / 2), y: 0, z: 0, w: Math.cos(radians / 2) };
}

async function prepared(headingChange: number) {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const landed = prepareJumpLanding(body, { x: 0, y: 0, z: 2 }, 0, 0, 0.05, false)(0.1);
  const centre: IAutoMovieVector3 = { ...landed.touched, y: landed.touched.y + 0.1 };
  return { landed, centre, touchdown: prepareJumpTouchdownRotation(body, landed, centre, headingChange, "tia") };
}

test("bounds the turn so the farthest landing point moves no more than the jump limit", async () => {
  const { centre, touchdown } = await prepared(0);
  const limit: number = HUMAN_MOTION_AUDIT_LIMITS.jump;
  assert.equal(touchdown.turnedLanding, false);
  // tolerance = 2·asin(limit / 4r) / √3; the radius reaches at least the touchdown root.
  const radius: number = limit / (4 * Math.sin((touchdown.angularTolerance * Math.sqrt(3)) / 2));
  assert.ok(radius >= 0.1 - 1e-12);
  // A turn about the centre moves a point at the radius by 2r·sin(θ/2).
  const edge: number = 2 * Math.asin(limit / (2 * radius));
  assert.doesNotThrow(() => touchdown.check({ about: centre, turn: aboutX(edge * 0.99) }));
  assert.throws(() => touchdown.check({ about: centre, turn: aboutX(edge * 1.01) }), AutoMovieMotionHumanRefusal);
});

test("admits a moved pivot without a turn and refuses a pivot that drifts under one", async () => {
  const { centre, touchdown } = await prepared(0);
  const limit: number = HUMAN_MOTION_AUDIT_LIMITS.jump;
  const radius: number = limit / (4 * Math.sin((touchdown.angularTolerance * Math.sqrt(3)) / 2));
  // Half the admitted turn about the centre moves the farthest point about half the limit.
  const half: IAutoMovieQuaternion = aboutX(Math.asin(limit / (2 * radius)));
  assert.doesNotThrow(() => touchdown.check({ about: centre, turn: half }));
  // Off the turn's axis, a pivot three radii away swings the centre by three times that.
  const moved: IAutoMovieVector3 = { x: centre.x, y: centre.y, z: centre.z + 3 * radius };
  assert.doesNotThrow(() => touchdown.check({ about: moved, turn: { x: 0, y: 0, z: 0, w: 1 } }));
  assert.throws(() => touchdown.check({ about: moved, turn: half }), AutoMovieMotionHumanRefusal);
});

test("reports a turned landing and expects the heading's turn", async () => {
  const { centre, touchdown } = await prepared(90);
  assert.equal(touchdown.turnedLanding, true);
  // No turn at all is a quarter turn short of the expected heading.
  assert.throws(() => touchdown.check({ about: centre, turn: { x: 0, y: 0, z: 0, w: 1 } }), AutoMovieMotionHumanRefusal);
});
