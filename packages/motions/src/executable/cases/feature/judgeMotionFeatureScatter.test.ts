import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { judgeMotionFeatureScatter } from "./judgeMotionFeatureScatter";

/** A hand that is `reach(t)` metres ahead of a root that itself walks a metre a second. */
function judge(promise: Omit<IMotionFeaturePromise.IScatter, "type" | "what">, reach: (time: number) => number = () => 0): boolean {
  return judgeMotionFeatureScatter({ type: "scatter", what: "repeats", ...promise }, {
    instant: (at) => {
      if (typeof at === "string" || at.type !== "after") throw new Error("These instants are seconds.");
      return at.seconds;
    },
    place: (point, along) => (time) => along.z * (time + (point.type === "root" ? 0 : reach(time))),
    dispersion: ({ values }) => {
      const flat = values.map((value) => typeof value === "number" ? value : value.z);
      const mean = flat.reduce((sum, value) => sum + value, 0) / flat.length;
      return { success: true, value: Math.sqrt(flat.reduce((sum, value) => sum + (value - mean) ** 2, 0) / flat.length) };
    },
  }).passed;
}

function second(seconds: number): IMotionFeatureCase.Instant {
  return { type: "after", of: { type: "film", bound: "start" }, seconds };
}

function spans(...lengths: readonly number[]): IMotionFeaturePromise.IRepeats {
  return { type: "spans", spans: lengths.map((length, i) => ({ from: second(i), to: second(i + length) })) };
}

function places(on?: IMotionFeaturePoint): IMotionFeaturePromise.IRepeats {
  return {
    type: "places",
    places: [0, 1, 2, 3].map((time) => ({
      point: { type: "socket", socket: "palmRight" }, at: second(time), ...(on === undefined ? {} : { on }),
    })),
  };
}

test("spans of one act scatter by their lengths, wherever they lie", () => {
  assert.equal(judge({ of: spans(0.4, 0.6), minimum: 0.09, maximum: 0.11 }), true);
  assert.equal(judge({ of: spans(0.5, 0.5), maximum: 1e-9 }), true);
  assert.equal(judge({ of: spans(0.5, 0.5), minimum: 0.01 }), false);
  assert.equal(judge({ of: spans(0.4, 0.6) }), false);
});

test("places are read from the point they belong to", () => {
  const still = (): number => 0.5;
  assert.equal(judge({ of: places({ type: "root" }), maximum: 1e-9 }, still), true);
  assert.equal(judge({ of: places(), maximum: 1e-9 }, still), false);
  assert.equal(judge({ of: places({ type: "root" }), minimum: 0.09, maximum: 0.11 }, (time) => time % 2 === 0 ? 0.4 : 0.6), true);
});

test("one scatter is a multiple of another of the same kind", () => {
  assert.equal(judge({ of: spans(0.3, 0.7), against: spans(0.4, 0.6), minimum: 1.9, maximum: 2.1 }), true);
  assert.equal(judge({ of: spans(0.4, 0.6), against: spans(0.4, 0.6), minimum: 1.9 }), false);
  assert.equal(judge({ of: spans(0.4, 0.6), against: spans(0.5, 0.5), minimum: 1 }), false);
  assert.equal(judge({ of: spans(0.4, 0.6), against: places(), minimum: 0 }), false);
  assert.throws(() => judge({ of: spans(0.5), minimum: 0 }), /two repeats/);
});
