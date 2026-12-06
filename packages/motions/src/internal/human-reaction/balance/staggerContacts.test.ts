import type { AutoMovieHumanSide, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { staggerContacts } from "./staggerContacts";
import type { IStaggerRecovery } from "./stagger-recover/IStaggerRecovery";
import type { IStaggerRecoveryStep } from "./stagger-recover/IStaggerRecoveryStep";

function step(side: AutoMovieHumanSide, start: number, land: number): IStaggerRecoveryStep {
  const placement = { ankle: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  return { side, from: placement, to: placement, start, land };
}

function recovery(steps: IStaggerRecoveryStep[]): IStaggerRecovery {
  const zero = () => ({ x: 0, y: 0, z: 0 });
  return { steps, caught: zero(), settled: 1, centre: zero(), trajectory: zero, pressure: zero, extrapolated: zero };
}

function windows(all: IAutoMovieMotionHumanContactWindow[], part: string): [number, number][] {
  return all.filter((w) => w.part === part).map((w) => [w.start, w.end]);
}

test("plants each foot between its steps, in shares of the duration", () => {
  const all = staggerContacts(
    recovery([step("right", 0.2, 0.5), step("left", 0.5, 0.8), step("right", 0.8, 1.2)]),
    2,
  );
  assert.deepEqual(windows(all, "rightFoot"), [[0, 0.1], [0.25, 0.4], [0.6, 1]]);
  assert.deepEqual(windows(all, "leftFoot"), [[0, 0.25], [0.4, 1]]);
  for (const w of all) {
    assert.equal(w.kind, "plant");
    assert.deepEqual(w.support, { kind: "ground" });
  }
});

test("opens no plant before a step that starts at once, and plants an unstepped foot throughout", () => {
  const all = staggerContacts(recovery([step("left", 0, 0.3)]), 1);
  assert.deepEqual(windows(all, "leftFoot"), [[0.3, 1]]);
  assert.deepEqual(windows(all, "rightFoot"), [[0, 1]]);
});

test("clamps a landing after the duration to the end", () => {
  const all = staggerContacts(recovery([step("right", 0.5, 1.5)]), 1);
  assert.deepEqual(windows(all, "rightFoot"), [[0, 0.5], [1, 1]]);
});
