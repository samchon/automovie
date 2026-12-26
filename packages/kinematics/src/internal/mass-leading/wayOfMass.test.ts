import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { wayOfMass } from "./wayOfMass";

/** Metres per second along X. */
const SPEED = 0.3;

describe("The way on which a box already moves its mass", (): void => {
  test("two solves of one second that disagree on its speed do not accelerate it", (): void => {
    const [first, second] = [0.4, 0.4 + 5e-14];
    const way = carry(first, second, 0.0001);
    for (const time of [0.2, first, second, 0.7])
      assert.ok(Math.abs(evaluateStagedCurve(way, time, 2)[0]!) <= 1e-3, `${evaluateStagedCurve(way, time, 2)[0]} m/s^2 at ${time} s`);
    // The speed that it has behind both is that of the later one.
    assert.ok(Math.abs(evaluateStagedCurve(way, 0.7, 1)[0]! - (SPEED + 0.0001)) <= 1e-9);
  });

  test("one that gets faster over a tenth of a second is accelerated", (): void => {
    assert.ok(Math.abs(evaluateStagedCurve(carry(0.4, 0.5, 0.2), 0.45, 2)[0]! - 2) <= 1e-6);
  });
});

/** The way of a box whose speed along X grows evenly by a part between two seconds. */
function carry(first: number, second: number, more: number) {
  const interval = { start: 0, end: 1 };
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "carried", end: atMoment("end"),
    bodies: [placeBody("box", createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 10, sites: [] }))],
    statements: [momentAt("end", 1)],
  });
  const during: number = second - first;
  const still: readonly number[] = [0, 0, 0, 0];
  const pieces: readonly IAutoMovieResolvedPieces[] = [{
    body: 0, interval, holder: -1, coordinates: [], still: new Float64Array(0),
    attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    place: {
      kind: "place", width: 3, times: Float64Array.of(0, first, second, 1),
      coefficients: Float64Array.from([
        [0, SPEED, 0, 0],
        [SPEED * first, SPEED, more / (2 * during), 0],
        [SPEED * second + (more * during) / 2, SPEED + more, 0, 0],
      ].flatMap((x) => [...x, ...still, ...still])),
    },
  }];
  const way = wayOfMass(timed, pieces, {
    body: 0, isLed: false, isAhead: false, until: 1, phases: [{ phase: 0, interval, bodies: [0], contacts: [], burdens: [] }],
  });
  assert.ok(way.success);
  return way.value;
}
