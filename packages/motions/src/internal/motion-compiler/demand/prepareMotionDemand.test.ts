import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionDemandProjection } from "./IMotionDemandProjection";
import { prepareMotionDemand } from "./prepareMotionDemand";

test("each adaptive footfall evaluates each requested instant once, independently of its neighbors", (): void => {
  let calls: number = 0;
  function fit(height: number): (time: number) => IAutoMovieVector3 {
    return prepareMotionDemand().sample({ type: "owned", read: (time: number): IAutoMovieVector3 => {
      ++calls;
      return { x: time, y: height, z: 0 };
    } }).read;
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
  const retry: ReturnType<typeof fit> = prepareMotionDemand().sample({ type: "owned", read: (time: number): IAutoMovieVector3 => {
    if (++attempts === 1) throw refusal;
    return low(time);
  } }).read;
  assert.throws((): IAutoMovieVector3 => retry(1), (error: unknown): boolean => error === refusal);
  assert.equal(retry(1), low(1));
  assert.equal(retry(1), low(1));
  assert.equal(attempts, 2);
});


test("a borrowed producer seeds only its channel and cannot leak a mutable buffer into playback", (): void => {
  type Point = { y: number };
  const fit: ReturnType<typeof prepareMotionDemand> = prepareMotionDemand();
  let reads: number = 0;
  const buffer: Point = { y: 0 };
  function probe(t: number): Point {
    ++reads;
    buffer.y = t;
    return buffer;
  }
  const prepared: IMotionDemandProjection<Point> = fit.sample({
    type: "snapshot", read: probe, copy: (value: Point): Point => ({ ...value }),
  });
  const live: IMotionDemandProjection<Point> = fit.sample({ type: "live", read: probe });
  prepared.offer(-0, buffer);
  buffer.y = 3;
  prepared.offer(-0, buffer);
  live.offer(-0, buffer);
  // The seed is positive zero at a negative-zero argument. Probe returns
  // its argument verbatim, so these checks must distinguish both signs.
  assert.equal(prepared.read(-0).y, 0);
  prepared.read(0).y = 1;
  assert.equal(prepared.read(0).y, 0);
  assert.equal(reads, 1);
  for (let i: number = 0; i < 2; ++i) {
    assert.equal(live.read(-0).y, -0);
    assert.equal(prepared.read(Infinity).y, Infinity);
    assert.ok(Number.isNaN(prepared.read(NaN).y));
  }
  assert.equal(reads, 7);
  fit.close();
  prepared.offer(-0, { y: 8 });
  for (let i: number = 0; i < 2; ++i) assert.equal(prepared.read(-0).y, -0);
  assert.equal(reads, 9);
});

test("pressure from another channel can only evict pure work", (): void => {
  const fit: ReturnType<typeof prepareMotionDemand> = prepareMotionDemand();
  let reads: number = 0;
  const root: IMotionDemandProjection<number> = fit.sample({
    type: "owned", read: (time: number): number => { ++reads; return -time; },
  });
  const site: IMotionDemandProjection<number> = fit.sample({
    type: "owned", read: (time: number): number => time,
  });
  // Both projections carry exact integer seconds, with opposite signs.
  assert.equal(root.read(1), -1);
  for (let time: number = 1; time <= 2047; ++time) assert.equal(site.read(time), time);
  assert.equal(root.read(1), -1);
  assert.equal(reads, 1);
  assert.equal(site.read(2048), 2048);
  assert.equal(root.read(1), -1);
  assert.equal(root.read(1), -1);
  assert.equal(reads, 2);
  fit.close();
});


test("a sibling offered from a snapshot accessor remains the first producer", (): void => {
  const fit: ReturnType<typeof prepareMotionDemand> = prepareMotionDemand();
  let copies: number = 0;
  const projection: IMotionDemandProjection<number> = fit.sample({
    type: "snapshot",
    read: (time: number): number => time,
    copy(value: number): number {
      if (++copies === 1) projection.offer(1, 2);
      if (value === 3) fit.close();
      return value;
    },
  });
  projection.offer(1, 1);
  // Exact integer tokens distinguish the sibling's projection from a new read.
  assert.equal(projection.read(1), 2);
  projection.offer(1, 3);
  assert.equal(projection.read(1), 2);
  projection.offer(4, 3);
  assert.equal(projection.read(1), 1);
  assert.equal(projection.read(4), 4);
});
