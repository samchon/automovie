import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareStaggerPendulumTrajectories } from "./prepareStaggerPendulumTrajectories";
import type { IStaggerRecoveryPhase } from "./stagger-recover/IStaggerRecoveryPhase";

/** A phase whose state moves at a constant velocity from its own start. */
function phase(start: number, origin: number, speed: number, pressure: number): IStaggerRecoveryPhase {
  const p: IAutoMovieVector3 = { x: pressure, y: 0.5, z: 0 };
  return {
    start,
    p,
    read: (t: number) => ({ p, s: { x: origin + speed * t, y: 0.9, z: 0 }, v: { x: speed, y: 0, z: 0 } }),
  };
}

const PHASES: IStaggerRecoveryPhase[] = [phase(0, 0, 1, 0.1), phase(0.4, 0.4, 0.5, 0.3), phase(0.4, 9, 0, 0), phase(1, 0.7, 0, 0.6)];
const CENTRE: IAutoMovieVector3 = { x: 2, y: 1, z: -1 };

test("reads the last phase started at or before the second, from its own start", () => {
  const read = prepareStaggerPendulumTrajectories(PHASES, 4, CENTRE);
  assert.equal(read.trajectory(0.2).x, 0.2);
  assert.equal(read.trajectory(0.4).x, 9);
  assert.equal(read.trajectory(0.9).x, 9);
  assert.equal(read.trajectory(1.5).x, 0.7);
  assert.equal(read.trajectory(-1).x, 0);
});

test("puts the pressure centre on the floor about the centre", () => {
  const read = prepareStaggerPendulumTrajectories(PHASES, 4, CENTRE);
  assert.deepEqual(read.pressure(0.2), { x: 2.1, y: 0, z: -1 });
  assert.deepEqual(read.pressure(1.2), { x: 2.6, y: 0, z: -1 });
});

test("extrapolates the centre of mass by v / w on the floor (Hof 2005)", () => {
  const read = prepareStaggerPendulumTrajectories(PHASES, 4, CENTRE);
  const x: IAutoMovieVector3 = read.extrapolated(0.2);
  assert.ok(Math.abs(x.x - (2 + 0.2 + 1 / 4)) < 1e-12);
  assert.equal(x.y, 0);
  assert.equal(x.z, -1);
});
