import assert from "node:assert/strict";
import { test } from "vitest";

import type { IUnitStep } from "./IUnitStep";
import { LEAST_DONE } from "./LEAST_DONE";
import { completeStep } from "./completeStep";
import { earlyLead } from "./earlyLead";
import { meetTurn } from "./meetTurn";
import { prepareLevelStep } from "./prepareLevelStep";
import { prepareUnitStep } from "./prepareUnitStep";
import { readTerm } from "./readTerm";
import { shareForRate } from "./shareForRate";

/** Steps whose pieces are cubes, and steps of even acceleration with and without a cruise. */
const STEPS: readonly (readonly [name: string, step: IUnitStep])[] = [
  ...[1 / 3, 0.4, 0.5, 2 / 3].map((peak) => [`eased at ${peak}`, prepareUnitStep(peak)] as const),
  ...[1.05, 1.4, 1.9, 2].flatMap((greatest) =>
    [1 / 3, 0.5, 2 / 3].map((peak) => [`level at ${peak} up to ${greatest}`, prepareLevelStep(peak, greatest)] as const)),
];

/** A step that counts how often its curve is evaluated. */
function count(step: IUnitStep): { readonly step: IUnitStep; readonly reads: () => number } {
  let reads: number = 0;
  return {
    step: { ...step, get coefficients(): Float64Array { ++reads; return step.coefficients; } },
    reads: () => reads,
  };
}

test.each(STEPS)("%s has done its least part at its least share", (_, step) => {
  assert.ok(Math.abs(readTerm(step, step.low, "left")[0] - LEAST_DONE) <= 1e-14);
});

test("the least share of a step is written down and not searched for", (): void => {
  for (const [name, step] of STEPS) {
    let reads: number = 0;
    const counted: Float64Array = new Proxy(step.coefficients, {
      get(target: Float64Array, key: string | symbol, receiver: unknown): unknown {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const completed: IUnitStep = completeStep(step.peak, step.times, counted);
    assert.ok(Math.abs(readTerm(step, completed.low, "left")[0] - LEAST_DONE) <= 1e-14);
    assert.ok(reads > 0 && reads <= 8, `${name}: ${reads} coefficient reads`);
  }
});

test.each(STEPS)("%s has each asked rate at one share, found by a formula", (name, step) => {
  for (const rate of [1e-9, 1e-4, 0.1, 0.5, 1, 1.01, 1.5, 1.9, 1.999]) {
    const { step: watched, reads } = count(step);
    const share: number = shareForRate(watched, rate);
    const [done, speed] = readTerm(step, share, "left");
    const product: number = (share * speed) / done;
    if (share === step.low) assert.ok(product <= rate);
    else assert.ok(Math.abs(product - rate) <= 1e-9, `${name}: ${rate} asked and ${product} met at ${share}`);
    assert.ok(share >= step.low && share <= 1);
    assert.ok(reads() <= 12, `${name}: ${reads()} reads for a rate of ${rate}`);
  }
});

test("the next movement has done half of the way when the target is met, or begins as stated", (): void => {
  for (const [name, step] of STEPS)
    for (const share of [1, 0.8])
      for (const ratio of [-2, 0, 0.5, 3, 40]) {
        const { step: watched, reads } = count(step);
        const [gap, stated] = [1.5, 0.9];
        const lead: number = earlyLead(watched, share, gap, stated, ratio);
        const doneAt = (seconds: number): number =>
          (ratio * readTerm(step, (share * seconds) / (gap + seconds), "left")[0]) / readTerm(step, share, "left")[0];
        if (lead === stated) assert.ok(doneAt(stated) <= 0.5 + 1e-12);
        else assert.ok(Math.abs(doneAt(lead) - 0.5) <= 1e-12, `${name}, ratio ${ratio}: ${doneAt(lead)} at ${lead}`);
        assert.ok(lead >= 0 && lead <= stated);
        assert.ok(reads() <= 8, `${name}: ${reads()} reads for a ratio of ${ratio}`);
      }
  assert.equal(earlyLead(prepareUnitStep(0.5), 1, 1, 0, 3), 0);
});

test("a coordinate rests at the target at which it turns back, whichever of both movements is the faster one", (): void => {
  const branches: Set<string> = new Set();
  for (const [name, step] of STEPS)
    for (const size of [0.02, 0.3, 1, 5, 200])
      for (const stated of [0.05, 0.3, 2]) {
        const before = count(step);
        const after = count(step);
        const [seconds, next, met] = [1.2, 0.8, 0.9];
        const { share, lead } = meetTurn(
          { step: before.step, seconds, size },
          { step: after.step, seconds: next, size: 1, share: met },
          stated,
        );
        const [done, rate] = readTerm(step, share, "left");
        const leaving: number = (size * rate * share) / done / seconds;
        const whole: number = (next + lead) / met;
        const coming: number = readTerm(step, lead / whole, "left")[1] / readTerm(step, met, "left")[0] / whole;
        assert.ok(Math.abs(leaving - coming) <= 1e-9 * Math.max(1, leaving), `${name}, size ${size}: ${leaving} and ${coming}`);
        assert.ok(lead >= 0 && lead <= stated && share <= 1);
        assert.ok(before.reads() + after.reads() <= 20, `${name}: ${before.reads()} and ${after.reads()} reads`);
        branches.add(lead < Math.min(stated, (step.times[1]! / (1 - step.times[1]!)) * next) ? "shorter lead" : "whole lead");
      }
  assert.deepEqual([...branches].sort(), ["shorter lead", "whole lead"]);
});
