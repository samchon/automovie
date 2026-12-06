import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanContactFreedomTwisted } from "./prepareHumanContactFreedomTwisted";

const AXIS: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const ACROSS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const ASKED: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(25);
const turn = (axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion =>
  AutoMovieEngineQuaternion.prepareAxisAngle(axis)(degrees);
const after = (...turns: IAutoMovieQuaternion[]): IAutoMovieQuaternion =>
  turns.reduce((q: IAutoMovieQuaternion, t: IAutoMovieQuaternion) => AutoMovieEngineQuaternion.multiply(q, t), ASKED);
/** q and -q are one rotation. */
const same = (a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): boolean =>
  Math.abs(Math.abs(AutoMovieEngineQuaternion.dot(a, b)) - 1) < 1e-12;

test("keeps the hand's twist about the axis and drops its swing across it", (): void => {
  const twisted = prepareHumanContactFreedomTwisted(AXIS, undefined);
  assert.ok(same(twisted(ASKED, after(turn(AXIS, 40))), after(turn(AXIS, 40))));
  // The relative turn (cos 20 + k sin 20)(cos 15 + i sin 15) projects onto
  // the axis's (w, z) plane as cos 15 (cos 20, sin 20): the 40 degree twist.
  assert.ok(same(twisted(ASKED, after(turn(AXIS, 40), turn(ACROSS, 30))), after(turn(AXIS, 40))));
});

test("clamps the twist's signed angle to the bounds", (): void => {
  const twisted = prepareHumanContactFreedomTwisted(AXIS, { from: -20, to: 30 });
  const at = (degrees: number): IAutoMovieQuaternion => twisted(ASKED, after(turn(AXIS, degrees)));
  assert.ok(same(at(10), after(turn(AXIS, 10))));
  assert.ok(same(at(70), after(turn(AXIS, 30))));
  assert.ok(same(at(-90), after(turn(AXIS, -20))));
  // 200 degrees is -160 on the signed circle, below the least bound.
  assert.ok(same(at(200), after(turn(AXIS, -20))));
});

test("returns the asked rotation where the turn is a half turn across the axis", (): void => {
  assert.equal(prepareHumanContactFreedomTwisted(AXIS, undefined)(ASKED, after(turn(ACROSS, 180))), ASKED);
});
