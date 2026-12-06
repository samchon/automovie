import type { AutoMovieHumanSide, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IPrepareRiseFeetProps } from "./prepare-rise-feet/IPrepareRiseFeetProps";
import { prepareRiseFeet } from "./prepareRiseFeet";

describe("prepareRiseFeet", () => {
  // A leg builder that records the ankles it is asked for as each leg's goal.
  function recorder(): {
    calls: Record<AutoMovieHumanSide, IAutoMovieVector3>[];
    legged: IPrepareRiseFeetProps["legged"];
  } {
    const calls: Record<AutoMovieHumanSide, IAutoMovieVector3>[] = [];
    const legged = ((_root: IAutoMovieVector3, ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>) => {
      calls.push({ left: { ...ankles.left }, right: { ...ankles.right } });
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        leftLeg: { point: ankles.left, bend: { ...ankles.left, y: ankles.left.y + 0.4, z: ankles.left.z + 0.2 }, planted: true },
        rightLeg: { point: ankles.right, bend: { ...ankles.right, y: ankles.right.y + 0.4, z: ankles.right.z + 0.2 }, planted: true },
      };
      return limbs;
    }) as IPrepareRiseFeetProps["legged"];
    return { calls, legged };
  }
  const feet = { left: { x: 0.1, y: 0.08, z: 0.6 }, right: { x: -0.1, y: 0.08, z: 0.6 } };
  const drawn = { left: { x: 0.12, y: 0.08, z: 0.2 }, right: { x: -0.12, y: 0.08, z: 0.2 } };
  const root: IAutoMovieVector3 = { x: 0, y: 0.3, z: 0 };

  test("keeps a foot without a swing planted at its entry ankle throughout", () => {
    const { calls, legged } = recorder();
    const read = prepareRiseFeet({ feet, drawn, swings: { left: [0.2, 0.6] }, draw: 0.4, lift: 0.05, legged });
    for (const t of [0, 0.4, 1]) {
      const limbs = read(root, t);
      assert.deepEqual(calls.at(-1)!.right, feet.right);
      assert.equal(limbs.rightLeg?.planted, true);
    }
  });

  test("plants each swinging foot at its entry before the swing and at its drawn place after it", () => {
    const { calls, legged } = recorder();
    const read = prepareRiseFeet({ feet, drawn, swings: { left: [0.2, 0.6], right: [0.3, 0.7] }, draw: 0.4, lift: 0.05, legged });
    assert.equal(read(root, 0.2).leftLeg?.planted, true);
    assert.deepEqual(calls.at(-1), { left: feet.left, right: feet.right });
    assert.equal(read(root, 0.7).rightLeg?.planted, true);
    assert.deepEqual(calls.at(-1), { left: drawn.left, right: drawn.right });
  });

  test("swings the foot unplanted along the minimum-jerk line, lifted by a sine arch at mid-swing", () => {
    const { calls, legged } = recorder();
    const read = prepareRiseFeet({ feet, drawn, swings: { left: [0.2, 0.6] }, draw: 0.4, lift: 0.05, legged });
    const limbs = read(root, 0.4);
    assert.equal(limbs.leftLeg?.planted, false);
    assert.equal(limbs.rightLeg?.planted, true);
    // At u = 1/2 the minimum-jerk share is 1/2 and sin(pi/2) = 1.
    const ankle: IAutoMovieVector3 = calls.at(-1)!.left;
    assert.ok(Math.abs(ankle.x - 0.11) <= 1e-12);
    assert.ok(Math.abs(ankle.z - 0.4) <= 1e-12);
    assert.ok(Math.abs(ankle.y - (0.08 + 0.05)) <= 1e-12);
    // A quarter in, 10 s^3 - 15 s^4 + 6 s^5 at s = 1/4 gives 0.103515625.
    read(root, 0.3);
    const quarter: IAutoMovieVector3 = calls.at(-1)!.left;
    assert.ok(Math.abs(quarter.z - (0.6 - 0.4 * 0.103515625)) <= 1e-12);
    assert.ok(Math.abs(quarter.y - (0.08 + 0.05 * Math.SQRT1_2)) <= 1e-12);
  });

  test("never moves the entry or drawn ankles it was given", () => {
    const { legged } = recorder();
    const read = prepareRiseFeet({ feet, drawn, swings: { left: [0.2, 0.6] }, draw: 0.4, lift: 0.05, legged });
    for (const t of [0.25, 0.4, 0.55]) read(root, t);
    assert.deepEqual(feet.left, { x: 0.1, y: 0.08, z: 0.6 });
    assert.deepEqual(drawn.left, { x: 0.12, y: 0.08, z: 0.2 });
  });
});
