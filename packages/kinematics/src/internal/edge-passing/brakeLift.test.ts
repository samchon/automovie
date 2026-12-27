import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { WORLD_FRAME } from "../frame-moving/WORLD_FRAME";
import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { brakeLift } from "./brakeLift";

test("braking a lifted chain rejects a hidden reversal, a stop and an authored cap", () => {
  for (const capped of [false, true]) {
    const link = { length: 0.5, ...(capped && { freedom: { acceleration: 100 } }) };
    withTimed({
      ...TRIAL_SETTING, id: "arrival", end: atMoment("end"),
      bodies: [placeBody("arm", drawChain("arm", [link, link]), {}, true)],
      statements: [momentAt("start", 0), momentAt("end", 4)],
    }, (timed) => {
      const interval = { start: 0, end: 4 };
      const ask = (value: number, speed: number, sign: number) => {
        const pose = (angle: number, rate: number): IAutoMovieResolvedPose => ({
          bodies: [{
            body: 0, root: TRIAL_ORIGIN, velocity: null,
            values: Float64Array.of(angle * sign, angle * sign),
            rates: Float64Array.of(rate * sign, rate * sign),
          }],
        });
        const curve = {
          kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 4),
          coefficients: Float64Array.of(0, 0, 12 * sign, -2 * sign),
        };
        return brakeLift(timed, [{
          body: 0, interval, holder: -1, place: null, attitude: null,
          coordinates: [curve, curve], still: new Float64Array(2),
        }], [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }], {
          statement: 0, edge: "begin", moving: 1, frames: [WORLD_FRAME, WORLD_FRAME],
          interval, second: 3, height: 0.1, level: 0.1, lasts: false, held: null,
        }, {
          below: pose(54, 18),
          knot: { second: 3, pose: pose(value, speed), asked: [], parts: [] },
        });
      };
      for (const sign of [-1, 1]) {
        // Positive rates on both sides of the first half still allow
        // a negative interior rate when the displacement is too small.
        assert.equal(ask(34, 18, sign), null);
        assert.equal(ask(50, 0, sign), null);
        assert.equal(ask(50, -18, sign), null);
        const guided = ask(50, 18, sign);
        if (capped) assert.equal(guided, null);
        else {
          assert.ok(guided);
          assert.deepEqual(guided.map(({ second }) => second), [2, 2.5, 3]);
          const at = guided[2]!.pose.bodies[0]!;
          assert.equal(at.values[0], sign * 50);
          const v = at.rates![0]! * sign;
          assert.ok(21 <= v && v <= 28);
          const mid = guided[1]!.pose.bodies[0]!;
          const before = 24 * (mid.values[0]! * sign - 50) + 4 * mid.rates![0]! * sign + 8 * v;
          assert.ok(Math.abs(before - (84 - 4 * v)) < 1e-11);
        }
      }
    });
  }
});
