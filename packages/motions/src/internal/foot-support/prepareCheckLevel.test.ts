import { AutoMovieEngineFilmTolerance, AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareCheckLevel } from "./prepareCheckLevel";

const about = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const endpoint = { axis: "to", x: 0.3, z: 0.4 } as Parameters<typeof prepareCheckLevel>[0];
const check = prepareCheckLevel(endpoint);

test("admits a tilt whose rim lift over the rectangle's half-diagonal stays within the rigid tolerance", () => {
  // Half-diagonal 0.5 m: the rim rises 0.5 sin(tilt).
  const within: number = (Math.asin((0.9 * AutoMovieEngineFilmTolerance.RIGID) / 0.5) * 180) / Math.PI;
  check(about(within), 0);
  check(AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(70), 0);
});

test("refuses a tilt past the tolerance and an upturned rectangle on the endpoint's axis at its time", () => {
  const past: number = (Math.asin((1.1 * AutoMovieEngineFilmTolerance.RIGID) / 0.5) * 180) / Math.PI;
  for (const rotation of [about(past), about(180)]) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => check(rotation, 2));
    assert.equal(refusal?.axis, "to");
    assert.equal(refusal?.value, 2);
  }
});

test("refuses only an upturned rectangle of no extent", () => {
  const point = prepareCheckLevel({ ...endpoint, x: 0, z: 0 });
  point(about(80), 0);
  assert.ok(captureRefusal(AutoMovieMotionHumanRefusal, () => point(about(100), 0)) !== null);
});
