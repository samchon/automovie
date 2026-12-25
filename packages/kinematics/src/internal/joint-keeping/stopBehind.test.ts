import type { IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { stopBehind } from "./stopBehind";

const PASSES = { shapeStep: AutoMovieKinematicsEasedStep.shape };
const TIME = { begin: 1, peak: 1 / 2, share: 0.7, stop: null };

/** A coordinate that goes 30 degrees up to its target in one second. */
const ASKED = { time: TIME, second: 2, way: 30, rate: null, value: 30, least: -10, most: 1000 };

describe("What a coordinate still runs behind its last target", (): void => {
  test("is left to its own step while it fits into the range", (): void => {
    assert.equal(valueOf(stopBehind(PASSES, ASKED)), null);
  });

  test("is braked evenly over the room that is there when it does not fit", (): void => {
    const { product } = shape();
    const stop: number | null = valueOf(stopBehind(PASSES, { ...ASKED, most: 31 }));
    assert.ok(Math.abs(stop! - 2 / (product * 30)) < 1e-12);
    // The same way in the other direction has the same time.
    assert.equal(valueOf(stopBehind(PASSES, { ...ASKED, way: -30, value: -30, least: -31 })), stop);
  });

  test("counts exactly what the step has not done yet", (): void => {
    const { done } = shape();
    const run: number = (30 * (1 - done)) / done;
    assert.equal(valueOf(stopBehind(PASSES, { ...ASKED, most: 30 + 1.001 * run })), null);
    assert.notEqual(valueOf(stopBehind(PASSES, { ...ASKED, most: 30 + 0.999 * run })), null);
  });

  test("needs no stop of its own where the share follows from the speed, where it rests, and where no room is left", (): void => {
    assert.equal(valueOf(stopBehind(PASSES, { ...ASKED, most: 31, time: { ...TIME, share: null } })), null);
    assert.equal(valueOf(stopBehind(PASSES, { ...ASKED, most: 31, rate: 0 })), null);
    assert.equal(valueOf(stopBehind(PASSES, { ...ASKED, most: 30 })), null);
  });
});

function shape(): AutoMovieKinematicsEasedStep.IStep {
  return valueOf(AutoMovieKinematicsEasedStep.shape({ peak: TIME.peak, meets: { type: "share", share: TIME.share } }));
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
}
