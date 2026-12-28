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
