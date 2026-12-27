import type { IAutoMovieResolvedPieces, IAutoMovieRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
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

test("a centre close to a turning shaft still has centripetal acceleration", (): void => {
  const radius = 0.0003;
  const block = createBlockRig({ id: "shaft", half: { x: 0.01, y: 0.01, z: 0.01 }, mass: 1, sites: [] });
  const link = block.links[0]!;
  const rig: IAutoMovieRig = {
    ...block,
    links: [
      { id: "base", solids: [], mass: {
        mass: 0, centre: TRIAL_ORIGIN.position, moments: TRIAL_ORIGIN.position, products: TRIAL_ORIGIN.position,
      } },
      { ...link, mass: { ...link.mass!, centre: { x: radius, y: 0, z: 0 } } },
    ],
    joints: [{
      id: "shaftTurn", parent: "base", child: link.id, frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "spin", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
    }],
  };
  for (const end of [0.1, 0.2]) {
    const interval = { start: 0, end };
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "spinning", end: atMoment("end"),
      tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.001 },
      bodies: [placeBody("shaft", rig)], statements: [momentAt("end", end)],
    });
    const result = wayOfMass(timed, [{
      body: 0, holder: -1, interval, still: new Float64Array(1),
      coordinates: [{ kind: "scalar", width: 1, times: Float64Array.of(0, end), coefficients: Float64Array.of(0, 1440 / end, 0, 0) }],
      place: standCurve("place", [0, 1, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    }], {
      body: 0, until: end, isLed: false, isAhead: false,
      phases: [{ phase: 0, interval, bodies: [0], contacts: [], burdens: [] }],
    });
    assert.ok(result.success);
    for (let step = 0; step <= 64; ++step) {
      const second = end * step / 64;
      const omega = 8 * Math.PI / end;
      const [x, y] = evaluateStagedCurve(result.value, second, 2);
      assert.ok(Math.abs(x! + radius * omega ** 2 * Math.cos(omega * second)) <= 0.00981);
      assert.ok(Math.abs(y! + radius * omega ** 2 * Math.sin(omega * second)) <= 0.00981);
    }
  }
});

test("a repeated excursion retains the bends in a later phase", (): void => {
  const rest = new Float64Array(8);
  const each = [0, 0, 12, -16, ...rest, 1, 0, -12, 16, ...rest];
  for (const [start, end] of [[0, 5], [1, 5], [4999, 5000]] as const) {
    const interval = { start, end };
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "repeated", end: atMoment("end"),
      bodies: [placeBody("box", createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 10, sites: [] }))],
      statements: [momentAt("end", end)],
    });
    const read = (place: IAutoMovieStagedCurve) => {
      const full = { start: 0, end };
      const result = wayOfMass(timed, [{
        body: 0, interval: full, holder: -1, still: new Float64Array(), coordinates: [],
        place, attitude: standCurve("attitude", [0, 0, 0, 1], full),
      }], {
        body: 0, isLed: false, isAhead: false, until: end,
        phases: [{ phase: 0, interval, bodies: [0], contacts: [], burdens: [] }],
      });
      assert.ok(result.success);
      return result.value;
    };
    const repeated = read({
      kind: "place", width: 3, times: Float64Array.of(0, 0.5, 1),
      coefficients: Float64Array.from(each), repeats: { count: end, rise: new Float64Array(3) },
    });
    const written = read({
      kind: "place", width: 3, times: Float64Array.from({ length: 2 * (end - start) + 1 }, (_, i) => start + i / 2),
      coefficients: Float64Array.from(Array.from({ length: end - start }, () => each).flat()),
    });
    assert.deepEqual(repeated, written);
    for (let second = start; second < end; ++second) {
      assert.equal(evaluateStagedCurve(repeated, second + 0.5)[0], 1);
      assert.equal(evaluateStagedCurve(repeated, second + 0.25, 1)[0], 3);
      assert.equal(evaluateStagedCurve(repeated, second + 0.5, 2)[0], -24);
    }
  }
});
