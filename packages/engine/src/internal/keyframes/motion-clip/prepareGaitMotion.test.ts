import type { IAutoMovieGait, IAutoMovieGaitLimb } from "@automovie/interface";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareGaitMotion } from "./prepareGaitMotion";

// A linear 2 s stride: stance sweeps +10 to -10 over the first second, swing returns.
const LEFT: IAutoMovieGaitLimb = { bone: "leftUpperLeg", phase: 0, duty: 0.5, amplitude: 10 };
const WALK: IAutoMovieGait = { name: "walk", period: 2, limbs: [LEFT] };

function flexion(angle: number) {
  return [{ bone: "leftUpperLeg", flexion: angle, abduction: null, twist: null }];
}

describe("prepareGaitMotion", () => {
  test("bakes samples+1 evenly timed linear keys of one repeating cycle", () => {
    const motion = prepareGaitMotion("humanoid", WALK, 4)("walk-clip");
    assert.equal(motion.id, "walk-clip");
    assert.equal(motion.skeleton, "humanoid");
    assert.equal(motion.duration, 2);
    assert.equal(motion.loop, "repeat");
    assert.deepEqual(motion.gaitCycle, { period: 2, phaseAt: 0 });
    assert.deepEqual(
      motion.keyframes.map((key) => key.time),
      [0, 0.5, 1, 1.5, 2],
    );
    assert.deepEqual(motion.keyframes[0], {
      time: 0,
      pose: { skeleton: "humanoid", root: null, joints: flexion(10) },
      expression: null,
      easing: "linear",
      bezier: null,
    });
    // A quarter turn is mid-stance, half a turn opens swing, three quarters is mid-swing.
    assert.deepEqual(
      motion.keyframes.map((key) => key.pose.joints[0]!.flexion),
      [10, 0, -10, 0, 10],
    );
  });

  test("closes the loop on a copy of the opening pose", () => {
    const keys = prepareGaitMotion("humanoid", WALK, 3)("loop").keyframes;
    assert.deepEqual(keys.at(-1)!.pose, keys[0]!.pose);
  });

  test("seeds the bake at a wrapped phase and records it", () => {
    const bake = prepareGaitMotion("humanoid", WALK, 4);
    const seeded = bake("seeded", 2.5);
    // 2.5 s wraps to 0.5 s: the clip opens mid-stance and reaches the cycle start at 1.5 s.
    assert.deepEqual(seeded.gaitCycle, { period: 2, phaseAt: 0.5 });
    assert.deepEqual(
      seeded.keyframes.map((key) => key.pose.joints[0]!.flexion),
      [0, -10, 0, 10, 0],
    );
    assert.deepEqual(bake("behind", -0.5).gaitCycle, { period: 2, phaseAt: 1.5 });
  });

  test("bakes the declared root bob into each key", () => {
    const bob = prepareGaitMotion(
      "humanoid",
      { ...WALK, rootBob: { phase: 0.25, center: 0.1, amplitude: 0.05 } },
      2,
    )("bob");
    // Shifted a quarter turn, the crest sits at the cycle start and the trough half a turn later.
    const heights = bob.keyframes.map((key) => key.pose.root!.translation.y);
    assert.ok(nclose(heights[0]!, 0.15, 1e-15), `${heights[0]}`);
    assert.ok(nclose(heights[1]!, 0.05, 1e-15), `${heights[1]}`);
    assert.ok(nclose(heights[2]!, 0.15, 1e-15), `${heights[2]}`);
  });

  test("refuses a nonpositive sample count or period and a repeated row", () => {
    assert.throws(() => prepareGaitMotion("humanoid", WALK, 0), /gait samples must be a positive integer/);
    assert.throws(() => prepareGaitMotion("humanoid", { ...WALK, period: 0 }, 4), /gait period must be positive/);
    assert.throws(
      () => prepareGaitMotion("humanoid", { ...WALK, limbs: [LEFT, { ...LEFT, phase: 0.5 }] }, 4),
      /duplicate gait row for leftUpperLeg\.flexion/,
    );
  });
});
