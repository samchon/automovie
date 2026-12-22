import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IBodyCentre } from "./IBodyCentre";
import type { IBodyCurve } from "./IBodyCurve";
import { layBodyCurve } from "./layBodyCurve";
import { planBodyCentre } from "./planBodyCentre";

const PACE: number = 0.3, STRIDE: number = 0.85, END: number = 3;
/** The nearest that a shift may come to a bound that it is asked to keep: a hundredth of a row of a millimetre. */
const HELD: number = 1.1e-5;
const FORWARD = { x: 1, y: 0, z: 0 }, BACK = { x: -1, y: 0, z: 0 };

/** Keys at some times, with bounds that a time has to keep. */
function plan(times: readonly number[], edgesAt: (time: number) => readonly IBodyCentre.IEdge[], read: readonly number[] = times) {
  const curve: IBodyCurve = layBodyCurve({ controls: times.map((time) => ({ time, side: null })), ramp: 0.5, from: 0, to: END, rests: () => false });
  const result = planBodyCentre({ curve, keyOf: (control) => control, keys: times.length, pace: PACE, stride: STRIDE, from: 0, to: END, steps: 600,
    readings: read.map((time) => ({ time, left: false, edges: edgesAt(time) })) });
  /** Where the shift puts the capture point along x. */
  const captured = (time: number): number => curve.read(time, false)
    .reduce((sum, { control, value, rate }) => sum + result.shifts[control]!.x * (value + PACE * rate), 0);
  return { ...result, captured };
}
const frames = (rate: number): number[] => Array.from({ length: END * rate + 1 }, (_, i) => i / rate);

describe("planBodyCentre", () => {
  it("leaves a centre alone whose capture point stays inside", () => {
    const { outcome, shifts } = plan(frames(24), () => [{ normal: FORWARD, seconds: PACE, beyond: -0.05 }]);
    assert.equal(outcome.termination, "solved");
    for (const { x, z } of shifts) assert.ok(Math.hypot(x, z) < 1e-9, `${x}, ${z}`);
  });

  it("starts before a reach asks for it", () => {
    // From the first second on the capture point has to be a decimetre further back.
    const beyond = (time: number): number => time >= 1 ? 0.1 : -0.05;
    const { outcome, shifts, captured } = plan(frames(24), (time) => [{ normal: FORWARD, seconds: PACE, beyond: beyond(time) }]);
    assert.equal(outcome.termination, "solved");
    for (const time of frames(24)) assert.ok(captured(time) + beyond(time) <= HELD, `${time}: ${captured(time)}`);
    // The centre itself lags its capture point, so it is on its way before that second and there soon after.
    assert.ok(shifts[24]!.x < -0.01, `${shifts[24]!.x}`);
    assert.ok(Math.abs(shifts[60]!.x + 0.1) < 0.005, `${shifts[60]!.x}`);
    assert.ok(shifts.every(({ z }) => Math.abs(z) < 1e-9));
  });

  it("plans the same way however close the keys are", () => {
    const edges = (time: number): readonly IBodyCentre.IEdge[] => [{ normal: FORWARD, seconds: PACE, beyond: time >= 1 && time <= 2 ? 0.1 : -0.05 }];
    const [coarse, fine] = [24, 96].map((rate) => ({ rate, ...plan(frames(rate), edges) })) as
      [{ rate: number } & ReturnType<typeof plan>, { rate: number } & ReturnType<typeof plan>];
    for (const second of [0.75, 1, 1.5, 2, 2.5]) {
      const [a, b] = [coarse, fine].map(({ rate, shifts }) => shifts[second * rate]!.x) as [number, number];
      assert.ok(Math.abs(a - b) < 0.01, `${second}: ${a} and ${b}`);
    }
  });

  it("keeps bounds between two keys", () => {
    const times: readonly number[] = frames(8);
    const middle: number = 1 + 1 / 16;
    const { outcome, captured } = plan(times, (time) => [{ normal: FORWARD, seconds: PACE, beyond: time === middle ? 0.08 : -0.05 }], [...times, middle].sort((a, b) => a - b));
    assert.equal(outcome.termination, "solved");
    assert.ok(captured(middle) <= -0.08 + HELD, `${captured(middle)}`);
  });

  it("says where bounds contradict each other", () => {
    const { outcome } = plan(frames(24), () => [{ normal: FORWARD, seconds: PACE, beyond: 0.02 }, { normal: BACK, seconds: PACE, beyond: 0.02 }]);
    assert.equal(outcome.termination, "infeasible");
  });
});
