import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareJumpLanding } from "./prepareJumpLanding";

const TO: IAutoMovieVector3 = { x: 1, y: 7, z: 3 };

function flat(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

test("plants both feet a hip's half width apart across the destination, raised by the surface", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const half: number = Math.abs(body.rest[AutoMovieEngineBoneIndex.leftFoot]!.x);
  const { feet } = prepareJumpLanding(body, TO, 0, 0.25, 0.05, false)(0);
  // The destination's height is ignored: the feet stand an ankle above the surface.
  for (const foot of [feet.left, feet.right]) assert.ok(Math.abs(foot.ankle.y - body.measure.ankleHeight - 0.25) <= 1e-12);
  assert.ok(Math.abs(flat(feet.left.ankle, TO) - half) <= 1e-12);
  assert.ok(Math.abs(flat(feet.right.ankle, TO) - Math.abs(body.rest[AutoMovieEngineBoneIndex.rightFoot]!.x)) <= 1e-12);
  // Across the heading: the midpoint of the prints is the destination.
  const mid = { x: (feet.left.ankle.x + feet.right.ankle.x) / 2, y: 0, z: (feet.left.ankle.z + feet.right.ankle.z) / 2 };
  assert.ok(flat(mid, TO) <= Math.abs(half - Math.abs(body.rest[AutoMovieEngineBoneIndex.rightFoot]!.x)) / 2 + 1e-12);
});

test("touches down and absorbs below the stood root by 0.03 and 0.12 hip heights", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const l: number = body.measure.hipHeight;
  const read = prepareJumpLanding(body, TO, 30, 0, 0.05, false);
  const at = read(0.2);
  assert.ok(Math.abs(at.stood.y - at.touched.y - 0.03 * l) <= 1e-12);
  assert.ok(Math.abs(at.stood.y - at.absorbed.y - 0.12 * l) <= 1e-12);
  // Touchdown lies the capture offset plus the lean behind the stood root,
  // and a larger offset moves it straight back along the same line.
  assert.ok(Math.abs(flat(at.touched, at.stood) - 0.25) <= 1e-12);
  const further = read(0.5).touched;
  assert.ok(Math.abs(flat(further, at.stood) - 0.55) <= 1e-12);
  assert.ok(Math.abs(flat(further, at.touched) - 0.3) <= 1e-12);
  // The absorption keeps 0.3 of the upright lean: 0.7 of it behind the root.
  assert.ok(Math.abs(flat(at.absorbed, at.stood) - 0.7 * 0.05) <= 1e-12);
});

test("takes the whole lean out of a turned landing's absorption", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const at = prepareJumpLanding(body, TO, 0, 0, 0.05, true)(0);
  assert.ok(Math.abs(flat(at.absorbed, at.stood) - 0.05) <= 1e-12);
});
