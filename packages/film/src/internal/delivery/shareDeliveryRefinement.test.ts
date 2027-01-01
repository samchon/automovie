import assert from "node:assert/strict";
import { test } from "vitest";

import type { IDeliveryTrack } from "./IDeliveryTrack";
import { shareDeliveryRefinement } from "./shareDeliveryRefinement";

test("does not borrow a rounded midpoint after adjacent foreign probe failures", (): void => {
  const right: number = 9.25;
  const left: number = right - 2 ** -23;
  const grid: number[] = [left + 2 ** -25, left + 2 ** -24];
  const target: IDeliveryTrack = {
    channel: {
      source: ["model", "m", "part", "p"], path: "weights",
      interpolation: "sampled", times: [left, right],
    },
    metric: "weight", measure: "component", tolerance: 0.07, width: 1,
    keys: new Map([[left, [0]], [right, [0]]]),
    residual: 0.01, witness: right - 2 ** -25,
  };
  const collisions: number[] = [];
  assert.equal(shareDeliveryRefinement(
    [target], 8, new Map(grid.map((time) => [time, [Float64Array.of(1)]])),
    grid, new Map(), new Map(), [left, right],
    () => assert.fail("A peer cannot split adjacent encoded keys"),
    undefined, (track, pivot) => {
      assert.equal(track, target);
      collisions.push(pivot);
    },
  ), null);
  assert.deepEqual(collisions, [right - 2 ** -24]);
  assert.equal(target.residual, 0.01);
  assert.equal(target.witness, right - 2 ** -25);
});

test.each([32, 64])("inspects only the split among %i shared intervals", (count): void => {
  const keys = new Map<number, number[]>();
  const samples = new Map<number, Float64Array[]>();
  for (let i: number = 0; i <= count; ++i) {
    keys.set(i, [0]);
    if (i === count) break;
    for (const offset of [0.25, 0.5, 0.75])
      samples.set(i + offset, [Float64Array.of(0)]);
  }
  const left: number = count - 1;
  samples.set(left + 0.875, [Float64Array.of(1)]);
  const track: IDeliveryTrack = {
    channel: {
      source: ["model", "m", "part", "p"],
      path: "weights",
      interpolation: "sampled",
      times: [...keys.keys()],
    },
    metric: "weight",
    measure: "component",
    tolerance: 0.07,
    width: 1,
    keys,
  };
  let reads: number = 0;
  const row = samples.get.bind(samples);
  samples.get = (time) => {
    ++reads;
    return row(time);
  };
  let enumerations: number = 0;
  const times = keys.keys.bind(keys);
  keys.keys = () => {
    ++enumerations;
    return times();
  };
  let probes: number = 0;
  const grid = new Proxy([...samples.keys()].sort((a, b) => a - b), {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++probes;
      return Reflect.get(target, key, receiver);
    },
  });
  const seen: number[][] = [];
  const splits = new Map([[left, new Map([[count, left + 0.5]])]]);
  assert.equal(shareDeliveryRefinement(
    [track], 0, samples, grid, new Map(), splits, [],
    (slot, [a, mid, b, centered]) => {
      assert.ok(centered);
      seen.push([slot, a, mid, b]);
      return null;
    },
    undefined,
  ), null);
  assert.deepEqual(seen, [[0, left, left + 0.5, count]]);
  assert.ok(reads <= 4, `${reads} rows, ${enumerations} full key scans`);
  assert.equal(enumerations, 0);
  assert.ok(probes <= Math.ceil(Math.log2(grid.length)) + 10, `${probes} time reads`);
});

test("refreshes a foreign clock only after a new mandatory key is inserted", (): void => {
  const track: IDeliveryTrack = {
    channel: {
      source: ["model", "m", "part", "p"],
      path: "weights",
      interpolation: "sampled",
      times: [0, 1],
    },
    metric: "weight",
    measure: "component",
    tolerance: 0.07,
    width: 1,
    keys: new Map([[0, [0]], [1, [0]]]),
  };
  const grid = [0.25, 0.5, 0.75];
  const samples = new Map(grid.map((time) => [time, [Float64Array.of(time === 0.5 ? 1 : 0.5)]]));
  const clocks = new Map<IDeliveryTrack, number[]>();
  let scans: number = 0;
  const times = track.keys.keys.bind(track.keys);
  track.keys.keys = () => {
    ++scans;
    return times();
  };
  const seen: number[][] = [];
  for (let round: number = 0; round < 3; ++round)
    assert.equal(shareDeliveryRefinement(
      [track], 0, samples, grid, clocks, new Map(), [0, 0.5, 1],
      (slot, [a, mid, b, centered]) => {
        assert.ok(!centered);
        seen.push([slot, a, mid, b]);
        track.keys.set(mid, [1]);
        return null;
      },
      undefined,
    ), null);
  assert.deepEqual(seen, [[0, 0, 0.5, 1]]);
  assert.ok(scans <= 2);
});
