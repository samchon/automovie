import type { AutoMovieHumanSide } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import type { IStaggerRecoveryFoot } from "./IStaggerRecoveryFoot";
import type { IStaggerRecoveryStep } from "./IStaggerRecoveryStep";
import { prepareStaggerRecoveryFoot } from "./prepareStaggerRecoveryFoot";

function step(side: AutoMovieHumanSide, start: number, land: number): IStaggerRecoveryStep {
  const placement = { ankle: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  return { side, from: placement, to: placement, start, land };
}

// Alternating steps, each foot swinging while the other bears.
const STEPS: readonly IStaggerRecoveryStep[] = [
  step("right", 0, 0.25),
  step("left", 0.25, 0.5),
  step("right", 0.5, 0.8),
  step("left", 0.8, 1.1),
  step("right", 1.1, 1.4),
];

/** Brute-force reading by the definitions: last started, last landed, the swing in flight, a touchdown now. */
function expected(side: AutoMovieHumanSide, t: number) {
  const own: number[] = STEPS.flatMap((s, i) => (s.side === side ? [i] : []));
  const started: number | undefined = own.filter((i) => STEPS[i]!.start <= t).at(-1);
  const landed: number | undefined = own.filter((i) => STEPS[i]!.land <= t).at(-1);
  const next: number | undefined = own.find((i) => STEPS[i]!.land > t);
  return {
    started,
    landed,
    swinging: next !== undefined && STEPS[next]!.start <= t ? next : undefined,
    touching: landed !== undefined && STEPS[landed]!.land === t ? landed : undefined,
  };
}

test("keeps one side's steps, in order", () => {
  const left: IStaggerRecoveryFoot = prepareStaggerRecoveryFoot(STEPS, "left");
  assert.deepEqual(left.steps, [STEPS[1], STEPS[3]]);
  assert.deepEqual(prepareStaggerRecoveryFoot(STEPS, "right").steps, [STEPS[0], STEPS[2], STEPS[4]]);
});

test("reads the started, landed, swinging and touching step at every time and boundary", () => {
  for (const side of ["left", "right"] as const) {
    const foot: IStaggerRecoveryFoot = prepareStaggerRecoveryFoot(STEPS, side);
    const times: number[] = [-0.1, 1.6];
    for (const s of STEPS) times.push(s.start, s.land, (s.start + s.land) / 2);
    for (const t of times)
      assert.deepEqual(
        {
          started: foot.started(t),
          landed: foot.landed(t),
          swinging: foot.swinging(t),
          touching: foot.touching(t),
        },
        expected(side, t),
        `${side} ${t}`,
      );
  }
});

test("reads in any order with the same results", () => {
  const foot: IStaggerRecoveryFoot = prepareStaggerRecoveryFoot(STEPS, "right");
  const forward: (number | undefined)[] = [0.1, 0.6, 1.2, 1.4].map(foot.swinging);
  const backward: (number | undefined)[] = [1.4, 1.2, 0.6, 0.1].map(foot.swinging).reverse();
  assert.deepEqual(forward, backward);
  assert.deepEqual(forward, [0, 2, 4, undefined]);
});

test("reads nothing for a side with no steps", () => {
  const foot: IStaggerRecoveryFoot = prepareStaggerRecoveryFoot([step("left", 0, 1)], "right");
  assert.deepEqual([foot.started(0.5), foot.landed(2), foot.swinging(0.5), foot.touching(1)], [
    undefined,
    undefined,
    undefined,
    undefined,
  ]);
});
