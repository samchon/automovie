import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawRig } from "../test/drawRig";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { playInLegs } from "../test/playInLegs";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";

const rig: IAutoMovieRig = {
  ...drawRig([-1, 0, 0, 1, 1], () => ({ range: null })),
  couplings: [
    ...["j3", "j4"].map((of) => ({
      type: "sum" as const, id: of + "Gear",
      terms: [{ coordinate: { of }, factor: 1 }, { coordinate: { of: "j1" }, factor: 1 }],
      range: { least: 0, most: 0 },
    })),
    {
      id: "freewheel", type: "table", leader: { of: "j1" }, follower: { of: "j2" },
      repeats: true, at: "engaged", oneWay: { toward: "greater" },
      rows: [{ leader: 0, follower: 0 }, { leader: 360, follower: 720 }],
    },
  ],
};

for (const wheel of ["coasting", "early", "blocked"] as const)
  test(`a keyed crank with opposed pedals when the wheel is ${wheel}`, () => {
    const keys = wheel === "blocked" ? [[0, 0], [60, 0]] : [[0, 0], [60, 120], [60, 170]];
    const { played: { movement, checked: { violations } }, timed } = playInLegs({
      ...TRIAL_SETTING, id: "drive", end: atMoment("key" + (keys.length - 1)),
      bodies: [placeBody("drive", rig, {}, true)],
      statements: [
        ...keys.map((_, i) => momentAt("key" + i, i)),
        {
          type: "keys", id: "pedal", body: "drive", pace: { type: "keyed" },
          keys: keys.map((key, i) => ({
            at: atMoment("key" + i),
            values: key.map((value, j) => ({
              of: "j" + (j + 1), value,
              ...(wheel === "coasting" && i === 1 && j === 1 && { rate: 0 }),
            })),
          })),
        },
      ],
    });
    const coordinates = [1, 2, 3, 4].map((j) => {
      const index = timed.staging.bodies[0]!.rig.coordinates.findIndex(({ of }) => of === "j" + j);
      return movement.pieces[0]!.coordinates[index]!;
    });
    const detail = JSON.stringify({ violations, samples: keys.map((_, t) =>
      coordinates.map((curve) => evaluateStagedCurve(curve, t)[0])) });
    if (wheel === "blocked") {
      assert.ok(violations.some(({ of, worst, remains }) =>
        of.type === "statement" && worst === 1 && Math.abs(remains.value) > 20), detail);
      return;
    }
    if (wheel === "early") {
      // Without the stop, the middle rate is 127.5 degrees per second.
      // That puts the wheel behind twice the crank before they meet.
      assert.ok(violations.some(({ of, worst }) =>
        of.type === "limit" && of.part === "freewheel" && worst > 0 && worst <= 1), detail);
      return;
    }
    assert.deepEqual(violations, [], detail);
    for (const [second, [crank, spin]] of keys.entries())
      for (const [axis, value] of [crank!, spin!, -crank!, -crank!].entries())
        assert.ok(Math.abs(evaluateStagedCurve(coordinates[axis]!, second)[0]! - value) < 1e-9, detail);
    for (const second of [0.25, 0.5, 0.75, 1, 1.5]) {
      const [crank, spin, left, right] = coordinates.map((curve) => evaluateStagedCurve(curve, second)[0]!);
      assert.ok(Math.abs(left! + crank!) < 1e-9 && Math.abs(right! + crank!) < 1e-9, detail);
      assert.ok(Math.abs(spin! - 2 * crank! - (second > 1 ? 25 : 0)) < 1e-9, detail);
    }
  });
