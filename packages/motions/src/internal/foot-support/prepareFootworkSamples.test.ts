import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareFootworkSamples } from "./prepareFootworkSamples";

test("each adaptive footfall evaluates each requested instant once, independently of its neighbors", (): void => {
  let calls: number = 0;
  function fit(height: number): (time: number) => IAutoMovieVector3 {
    return prepareFootworkSamples((time: number): IAutoMovieVector3 => {
      ++calls;
      return { x: time, y: height, z: 0 };
    });
  }
  const low: ReturnType<typeof fit> = fit(1);
  const high: ReturnType<typeof fit> = fit(2);
  assert.equal(calls, 0);
  // Indexed instants are carried exactly in seconds. An epsilon would merge
  // adjacent probes or hide a reversal of signed zero.
  const times: number[] = [-0, 0, 0.5, 0.5 + Number.EPSILON / 2, 1];
  for (const t of [...times, ...times.slice().reverse(), 1, 0, -0, 0.5]) {
    assert.equal(low(t).x, t);
    assert.equal(high(t).x, t);
    assert.equal(low(t).y, 1);
    assert.equal(high(t).y, 2);
  }
  assert.equal(calls, 2 * times.length);
  const refusal: Error = new Error("The footfall was not resolved.");
  let attempts: number = 0;
  const retry: ReturnType<typeof fit> = prepareFootworkSamples((time: number): IAutoMovieVector3 => {
    if (++attempts === 1) throw refusal;
    return low(time);
  });
  assert.throws((): IAutoMovieVector3 => retry(1), (error: unknown): boolean => error === refusal);
  assert.equal(retry(1), low(1));
  assert.equal(retry(1), low(1));
  assert.equal(attempts, 2);
});
