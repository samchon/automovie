import type { IAutoMovieMotionInterval } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createCartRig } from "../test/trial/createCartRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { IRollingPlan } from "./IRollingPlan";
import { buildRollingIndex } from "./buildRollingIndex";
import { isRolled } from "./isRolled";
import { rollingEnds } from "./rollingEnds";

const CART: number = 0;
const times = (start: number, end: number): IAutoMovieMotionInterval => ({ start, end });

/** A cart of 4 seconds whose wheel is moved by touches in some times. */
const roll = (written: readonly IAutoMovieMotionInterval[]): ITimed => {
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "rolls", end: atMoment("end"),
    bodies: [placeBody("cart", createCartRig("cart", [{ id: "rear" }]), { place: TRIAL_ORIGIN })],
    statements: [momentAt("begin", 0), momentAt("end", 4)],
  });
  const lead = (interval: IAutoMovieMotionInterval) => ({ interval, shifts: false, turns: false, coordinates: [0] });
  const layers = [{ body: CART, leads: written.map(lead) }] as unknown as IRollingPlan["layers"];
  return { ...timed, rolling: { layers, written: written.map((interval) => ({ body: CART, coordinate: 0, interval })), led: [] } };
};

describe("The end of what rolls", (): void => {
  test.each([16, 32])("one wheel has %i independent rolling windows", (count) => {
    let bounds = 0;
    const intervals = Array.from({ length: count }, (_, i) => ({
      get start() { ++bounds; return 4 * i / count; },
      get end() { ++bounds; return (4 * i + 2) / count; },
    }));
    const base = roll(intervals);
    const { layers, written } = base.rolling;
    const index = buildRollingIndex(layers, written);
    // One start and one end for each lead and written interval suffice.
    const preparation = bounds;
    let visits = 0;
    const watch = (table: IRollingPlan.IIndex["leads"]) => new Map([[CART, new Map([[0,
      new Proxy(table.get(CART)!.get(0)!, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
          return Reflect.get(target, key, receiver);
        },
      }),
    ]])]]);
    const indexed = { ...base, rolling: { ...base.rolling, index: {
      leads: watch(index.leads), written: watch(index.written),
    } } };
    for (let i = 0; i < count; ++i)
      assert.ok(isRolled(indexed, CART, 0, (4 * i + 1) / count));
    // Two ordered lookups per window, each with at most one final candidate.
    const depth = 32 - Math.clz32(count);
    assert.ok(visits <= 2 * count * (depth + 1),
      JSON.stringify({ preparation, visits }));
    assert.ok(preparation <= 4 * count, String(preparation));
    // Approaches use the same union, with no second scan of the leads.
    bounds = visits = 0;
    const ends = Array.from({ length: count }, (_, i) => (4 * i + 2) / count);
    assert.deepEqual(rollingEnds(indexed, CART, 0), ends);
    assert.equal(bounds, 0);
    assert.ok(visits > 0 && visits <= count);
    assert.deepEqual(rollingEnds(base, CART, 0), ends);
    assert.ok(bounds > 0 && bounds <= 2 * count);
  });

  test("a shuffled wheel keeps the holes between adjacent writes and the final closed end", () => {
    for (const [windows, expected] of [
      [[times(2, 4), times(0, 1), times(1, 2)], [4]],
      [[times(2, 4), times(0, 2), times(1, 3), times(1, 1)], [4]],
      [[times(0, 1), times(1.5, 2), times(2, 4)], [1, 4]],
    ] as const) {
      const plain = roll(windows);
      const { layers, written } = plain.rolling;
      const indexed = { ...plain, rolling: { ...plain.rolling, index: buildRollingIndex(layers, written) } };
      assert.deepEqual(rollingEnds(plain, CART, 0), expected);
      assert.deepEqual(rollingEnds(indexed, CART, 0), expected);
      for (const second of [0, 0.5, 1, 1.25, 1.5, 2, 2.5, 3, 4])
        assert.equal(isRolled(indexed, CART, 0, second), isRolled(plain, CART, 0, second));
    }
  });

  test("one touch goes over into the next one, and a gap ends it", (): void => {
    assert.deepEqual(rollingEnds(roll([times(0, 1), times(1, 2), times(3, 4)]), CART, 0), [2, 4]);
  });

  test("a run at a rate right behind it still stands on it, and so does the next one", (): void => {
    const run = (start: number, end: number, coordinate: number = 0) => ({ body: CART, coordinate, interval: times(start, end) });
    const timed: ITimed = roll([times(0, 1)]);
    const ends = (rates: readonly ReturnType<typeof run>[]): readonly number[] =>
      rollingEnds({ ...timed, rates: rates as unknown as ITimed["rates"] }, CART, 0);
    assert.deepEqual(ends([run(2, 3), run(1, 2)]), [1, 2, 3]);
    assert.deepEqual([ends([run(1.5, 3)]), ends([run(1, 2, 1)])], [[1], [1]]);
    // A written curve coasts beyond release. A stated rate starts at
    // release, not at the end of the coasting curve.
    const index = buildRollingIndex(timed.rolling.layers, [run(0, 4)]);
    const rates = [run(2, 3), run(1, 2)] as unknown as ITimed["rates"];
    assert.deepEqual(rollingEnds({ rolling: { ...timed.rolling, index }, rates }, CART, 0), [1, 2, 3]);
  });

  test("another body, another coordinate and the root have no end there", (): void => {
    const timed: ITimed = roll([times(0, 2)]);
    assert.deepEqual([rollingEnds(timed, 1, 0), rollingEnds(timed, CART, 1), rollingEnds(timed, CART, "root")], [[], [], []]);
  });

  test("a coordinate is moved within its time, and at both borders another one may lead", (): void => {
    const timed: ITimed = roll([times(1, 2)]);
    assert.deepEqual([0.5, 1, 1.5, 2, 3].map((second) => isRolled(timed, CART, 0, second)), [false, false, true, false, false]);
    assert.equal(isRolled(timed, CART, 1, 1.5), false);
  });

  test("nobody takes over at the last second of the body", (): void => {
    assert.equal(isRolled(roll([times(1, 4)]), CART, 0, 4), true);
  });

  test("indexed and unindexed rolling queries match across multiple layers, coordinates and empty plans", (): void => {
    const base: ITimed = roll([times(1, 2)]);
    assert.equal(isRolled({ ...base, rolling: { layers: [], written: [], led: [] } }, CART, 0, 1.5), false);
    const layers = Array.from({ length: 12 }, (_, i) => ({
      body: CART,
      leads: [{ interval: times(0.5, 3.5), shifts: false, turns: false, coordinates: [i] }],
    })) as unknown as IRollingPlan["layers"];
    const written = Array.from({ length: 12 }, (_, i) => ({
      body: CART,
      coordinate: i,
      interval: times(i % 2 === 0 ? 1 : 2, i % 2 === 0 ? 2 : 3),
    }));
    const plain: ITimed = { ...base, rolling: { layers, written, led: [] } };
    const indexed: ITimed = {
      ...base,
      rolling: { layers, written, led: [], index: buildRollingIndex(layers, written) },
    };
    for (const plan of [plain, indexed]) {
      for (let i = 0; i < 12; ++i) {
        assert.equal(isRolled(plan, CART, i, 1.5), i % 2 === 0, `coord ${i} at 1.5 s`);
        assert.equal(isRolled(plan, CART, i, 2.5), i % 2 === 1, `coord ${i} at 2.5 s`);
        assert.equal(isRolled(plan, CART, i, 1), false, `coord ${i} at start border`);
      }
      assert.equal(isRolled(plan, CART, 99, 1.5), false);
      assert.equal(isRolled(plan, 1, 0, 1.5), false);
    }
  });
});
