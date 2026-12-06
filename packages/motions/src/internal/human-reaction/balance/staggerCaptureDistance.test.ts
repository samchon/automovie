import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { staggerCaptureDistance } from "./staggerCaptureDistance";
import type { IStaggerCaptureDistanceInput } from "./stagger-capture-distance/IStaggerCaptureDistanceInput";

const INPUT: IStaggerCaptureDistanceInput = {
  w: 3.2,
  reach: 0.3,
  longest: 0.55,
  step: 0.35,
  first: 0.2,
};

/** Each step adds its longest length, decayed by e^(-w t) since the first touchdown. */
function summed(input: IStaggerCaptureDistanceInput, steps: number): number {
  if (steps <= 0) return input.reach;
  let sum: number = 0;
  for (let i: number = 0; i < steps; ++i)
    sum += input.longest * Math.exp(-input.w * input.step * i);
  return input.reach + Math.exp(-input.w * Math.max(0, input.first)) * sum;
}

test("equals the step-by-step decayed sum", () => {
  const distance = staggerCaptureDistance(INPUT);
  for (let steps: number = 0; steps <= 8; ++steps)
    assert.ok(Math.abs(distance(steps) - summed(INPUT, steps)) < 1e-12, `${steps}`);
});

test("keeps the reach with no step and treats a negative first time as zero", () => {
  assert.equal(staggerCaptureDistance(INPUT)(0), INPUT.reach);
  assert.equal(staggerCaptureDistance(INPUT)(-2), INPUT.reach);
  const late = staggerCaptureDistance({ ...INPUT, first: -0.4 });
  assert.ok(Math.abs(late(1) - (INPUT.reach + INPUT.longest)) < 1e-12);
});

test("grows with steps toward the geometric limit", () => {
  const distance = staggerCaptureDistance(INPUT);
  const q: number = Math.exp(-INPUT.w * INPUT.step);
  const limit: number =
    INPUT.reach + (Math.exp(-INPUT.w * INPUT.first) * INPUT.longest) / (1 - q);
  let previous: number = distance(0);
  for (let steps: number = 1; steps <= 20; ++steps) {
    const next: number = distance(steps);
    assert.ok(next > previous && next < limit, `${steps}`);
    previous = next;
  }
  assert.ok(limit - distance(40) < 1e-9);
});
