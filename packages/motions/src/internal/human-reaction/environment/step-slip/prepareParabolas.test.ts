import type { IAutoMovieMotionHumanPreparedCurve, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareParabolas } from "./prepareParabolas";

// Ascending powers of the segment's own seconds (the prepared-curve contract).
function read(curve: IAutoMovieMotionHumanPreparedCurve, segment: number, tau: number): IAutoMovieVector3 {
  const axis = (k: number): number => {
    const c = curve.coefficients.slice((segment * 3 + k) * 4, (segment * 3 + k) * 4 + 4);
    return c[0]! + c[1]! * tau + c[2]! * tau ** 2 + c[3]! * tau ** 3;
  };
  return { x: axis(0), y: axis(1), z: axis(2) };
}
function rate(curve: IAutoMovieMotionHumanPreparedCurve, segment: number, tau: number): IAutoMovieVector3 {
  const axis = (k: number): number => {
    const c = curve.coefficients.slice((segment * 3 + k) * 4, (segment * 3 + k) * 4 + 4);
    return c[1]! + 2 * c[2]! * tau + 3 * c[3]! * tau ** 2;
  };
  return { x: axis(0), y: axis(1), z: axis(2) };
}
const near = (a: IAutoMovieVector3, b: IAutoMovieVector3): boolean =>
  Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.y - b.y) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;

test("leaves the root at the entry velocity and arrives at the held travel under constant acceleration", () => {
  const root = { x: 1, y: 0, z: -2 };
  const entry = { x: 2, y: 0, z: 0.5 };
  const delta = { x: 1.2, y: 0, z: 0.3 };
  const { position, turn } = prepareParabolas(root, 0.8, entry, delta);
  assert.equal(turn, undefined);
  assert.deepEqual(position.times, [0, 0.8]);
  assert.ok(near(read(position, 0, 0), root));
  assert.ok(near(rate(position, 0, 0), entry));
  assert.ok(near(read(position, 0, 0.8), { x: 2.2, y: 0, z: -1.7 }));
  // Constant acceleration: the mean rate is the rate at the middle second.
  assert.ok(near(rate(position, 0, 0.4), { x: 1.5, y: 0, z: 0.375 }));
});

test("rests at the uphill turn and starts the descent from rest there", () => {
  const root = { x: 0, y: 0, z: 0 };
  const turn = { time: 0.3, delta: { x: 0.15, y: 0.05, z: 0 } };
  const curve = prepareParabolas(root, 1, { x: 1, y: 1 / 3, z: 0 }, { x: 0.05, y: 0, z: 0 }, turn);
  assert.equal(curve.turn, 0.3);
  assert.deepEqual(curve.position.times, [0, 0.3, 1]);
  assert.ok(near(read(curve.position, 0, 0.3), turn.delta));
  assert.ok(near(rate(curve.position, 0, 0.3), { x: 0, y: 0, z: 0 }));
  assert.ok(near(read(curve.position, 1, 0), turn.delta));
  assert.ok(near(rate(curve.position, 1, 0), { x: 0, y: 0, z: 0 }));
  assert.ok(near(read(curve.position, 1, 0.7), { x: 0.05, y: 0, z: 0 }));
});

test("ends at a turn that falls on the last second without a second segment", () => {
  const curve = prepareParabolas(
    { x: 0, y: 0, z: 0 },
    0.5,
    { x: 2, y: 0, z: 0 },
    { x: 0.5, y: 0, z: 0 },
    { time: 0.5, delta: { x: 0.5, y: 0, z: 0 } },
  );
  assert.deepEqual(curve.position.times, [0, 0.5]);
  assert.equal(curve.position.coefficients.length, 12);
});
