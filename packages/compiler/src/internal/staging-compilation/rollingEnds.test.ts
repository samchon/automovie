import type { IAutoMovieMotionInterval } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createCartRig } from "../test/trial/createCartRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import type { IRollingPlan } from "./IRollingPlan";
import type { ITimed } from "./ITimed";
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
});
