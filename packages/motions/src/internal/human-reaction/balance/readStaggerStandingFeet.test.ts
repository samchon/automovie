import type { AutoMovieHumanSide } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IStaggerDorsalPlant } from "./IStaggerDorsalPlant";
import { readStaggerStandingFeet } from "./readStaggerStandingFeet";
import type { IStaggerRecoveryStep } from "./stagger-recover/IStaggerRecoveryStep";
import { prepareStaggerRecoveryFoot } from "./stagger-recover/prepareStaggerRecoveryFoot";

test("uses the latest touchdown on each side even when the reads go backward", () => {
  const initial = { left: plant(-1), right: plant(1) };
  const landings = [plant(10), plant(20), plant(30)] as const;
  const steps: IStaggerRecoveryStep[] = [
    step("left", initial.left, landings[0], 1),
    step("right", initial.right, landings[1], 2),
    step("left", landings[0], landings[2], 3),
  ];
  const schedule = {
    left: prepareStaggerRecoveryFoot(steps, "left"),
    right: prepareStaggerRecoveryFoot(steps, "right"),
  };
  const actual = [3, 0.99, 2, 1, 2.99, 3].map((time) => {
    const standing = readStaggerStandingFeet(schedule, initial, landings, time);
    return [standing.left.placement.ankle.z, standing.right.placement.ankle.z];
  });
  assert.deepEqual(actual, [
    [30, 20],
    [-1, 1],
    [10, 20],
    [10, 1],
    [10, 20],
    [30, 20],
  ]);

  const first = readStaggerStandingFeet(schedule, initial, landings, 3);
  first.left.toes = 50;
  const again = readStaggerStandingFeet(schedule, initial, landings, 3);
  assert.equal(again.left.toes, 0);
  assert.equal(landings[2].toes, 0);
  assert.equal(again.left.placement, landings[2].placement);
});

function plant(z: number): IStaggerDorsalPlant {
  return {
    placement: {
      ankle: { x: 0, y: 0, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    toes: 0,
    distance: () => 0,
  };
}

function step(
  side: AutoMovieHumanSide,
  from: IStaggerDorsalPlant,
  to: IStaggerDorsalPlant,
  land: number,
): IStaggerRecoveryStep {
  return { side, from: from.placement, to: to.placement, start: land - 0.5, land };
}
