import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBetween } from "./prepareBetween";

const LINE: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const ASKED: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
const tilt = (degrees: number): IAutoMovieQuaternion =>
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(degrees);
const view = (q: IAutoMovieQuaternion): IAutoMovieVector3 => AutoMovieEngineQuaternion.rotateVector(q, LINE);
const degreesBetween = (a: IAutoMovieVector3, b: IAutoMovieVector3): number =>
  (Math.atan2(AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(a, b)), AutoMovieEngineVector3.dot(a, b)) * 180) /
  Math.PI;

test("follows the hand's view of the line while its angle from the asked view lies within the band", (): void => {
  const turned: IAutoMovieQuaternion = prepareBetween(LINE, 10, 40)(ASKED, tilt(25));
  assert.ok(vclose(view(turned), view(tilt(25)), 1e-12));
});

test("stops at the band's far edge and is pushed out to its near edge, in the plane of the two views", (): void => {
  const between = prepareBetween(LINE, 10, 40);
  const far: IAutoMovieVector3 = view(between(ASKED, tilt(70)));
  assert.ok(Math.abs(degreesBetween(view(ASKED), far) - 40) < 1e-9);
  assert.ok(vclose(far, view(tilt(40)), 1e-12));
  const near: IAutoMovieVector3 = view(between(ASKED, tilt(4)));
  assert.ok(vclose(near, view(tilt(10)), 1e-12));
});

test("returns the asked rotation itself when the band admits no turn", (): void => {
  assert.equal(prepareBetween(LINE, 0, 0)(ASKED, tilt(30)), ASKED);
  assert.equal(prepareBetween(LINE, -5, 20)(ASKED, ASKED), ASKED);
});

test("swings about the first direction across the line where the two views coincide and a least angle is asked", (): void => {
  // The first direction across +Y is +Y × +X = -Z: a right-handed turn of 15
  // degrees about it carries +Y toward +X.
  const turned: IAutoMovieQuaternion = prepareBetween(LINE, 15, 30)(ASKED, ASKED);
  assert.ok(vclose(view(turned), { x: Math.sin(Math.PI / 12), y: Math.cos(Math.PI / 12), z: 0 }, 1e-12));
});
