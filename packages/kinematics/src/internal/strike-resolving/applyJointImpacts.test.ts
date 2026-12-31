import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playSteps } from "../leg-solving/playSteps";
import { unrollCurve } from "../staged-motion/unrollCurve";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { applyJointImpacts } from "./applyJointImpacts";

/**
 * Two hinges. The keys turn the lower one by 10 degrees each second up to 20 degrees at 2 s and let it
 * come to rest at 25 degrees at 3 s. Nothing leads the upper one.
 */
const STAGING: IAutoMovieStaging = {
  ...TRIAL_SETTING, id: "struck", end: atMoment("end"),
  bodies: [placeBody("row", createRowRig("row", ["low", "high"]), {}, true)],
  statements: [
    momentAt("begin", 0), momentAt("next", 2), momentAt("end", 3),
    {
      type: "base", id: "turns", body: "row", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "keyed" },
      keys: ([["begin", 0, 10], ["next", 20, 10], ["end", 25, 0]] as const).map(([moment, value, rate]) => ({
        at: atMoment(moment), values: [{ of: "low", axis: "turn", value, rate }],
      })),
    },
  ],
};

describe("The rates that an impact gives to joints", (): void => {
  const HIT: number = 1.5;

  test("fade at the next key where a base leads and run on where nothing does", (): void => {
    const [low, high] = strike(HIT, new Map([[0, 0], [1, 8]]));
    // The lower one stands at 15 degrees and is back at its key with the rate of it.
    for (const [second, value, rate] of [[1, 10, 10], [HIT, 15, 0], [2, 20, 10], [2.5, 23.75, 5], [3, 25, 0]] as const)
      reads(low, second, value, rate, "low");
    // The upper one rested at 0 and turns on by 8 degrees each second.
    for (const [second, value, rate] of [[1, 0, 0], [HIT, 0, 8], [2, 4, 8], [3, 12, 8]] as const)
      reads(high, second, value, rate, "high");
    // An impact that gives them the rates of the movement leaves both as they are.
    const [same, still] = strike(HIT, new Map([[0, 10], [1, 0]]));
    for (const [second, value, rate] of [[1, 10, 10], [HIT, 15, 10], [2, 20, 10], [2.5, 23.75, 5], [3, 25, 0]] as const) {
      reads(same, second, value, rate, "low");
      reads(still, second, 0, 0, "high");
    }
  });

  test.each([-1, 1])("a later pass returns to the same key and one-sided rates as its expansion, sign %d", (sign) => {
    withTimed(STAGING, (timed) => {
      const played = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
      assert.ok(played.type === "played");
      const step = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 0));
      const repeated: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1, times: Float64Array.of(0, 0.5, 1),
        coefficients: Float64Array.of(0, 4 * sign, 0, 0, 2 * sign, -2 * sign, 0, 0),
        repeats: { count: 3, rise: Float64Array.of(sign) },
      };
      for (const [hit, end, incoming, outgoing] of [[1.75, 2, -2, 4], [2.25, 2.5, 4, -2]] as const) {
        for (const curve of [repeated, unrollCurve(repeated)]) {
          const withCurve = (piece: IAutoMovieResolvedPieces) => ({ ...piece, coordinates: [curve, null] });
          const movement = {
            ...played.movement, stated: played.movement.stated.map(withCurve), pieces: played.movement.pieces.map(withCurve),
          };
          const applied = applyJointImpacts(timed, movement, [], step, hit, new Map([[0, new Map([[0, 0]])]]));
          assert.ok(applied.success);
          assert.deepEqual(applied.value.corrections.at(-1)!.interval, { start: hit, end });
          const result = applied.value.pieces[0]!.coordinates[0]!;
          for (const [second, left, right] of [[hit, incoming, 0], [end, incoming, outgoing]] as const) {
            const value = evaluateStagedCurve(curve, second)[0]!;
            for (const side of ["left", "right"] as const) {
              const values = new Float64Array(1);
              const rates = new Float64Array(1);
              AutoMovieGeometryCubicPieceOperations.readStagedCurve(result, second, side, values, rates);
              near(values[0]!, value, 1e-9, "the impact and the next key stay in place");
              near(rates[0]!, sign * (side === "left" ? left : right), 1e-9, `rate on the ${side}`);
            }
          }
        }
      }
    });
  });

  test.each([-1, 1])("run out behind the last key without a way back to where it stood, sign %d", (sign): void => {
    // The last key stands at 1 s, and the base holds its 20 degrees until the end at 3 s.
    const [base] = STAGING.statements.filter((one) => one.type === "base");
    const held: IAutoMovieStaging = {
      ...STAGING, statements: [
        momentAt("begin", 0), momentAt("next", 1), momentAt("end", 3),
        { ...base!, keys: ([["begin", 0], ["next", 20]] as const).map(([moment, value]) => ({
          at: atMoment(moment), values: [{ of: "low", axis: "turn", value, rate: 0 }],
        })) },
      ],
    };
    const [low] = strike(HIT, new Map([[0, 8 * sign]]), held);
    const lasts: number = 3 - HIT;
    for (const share of [0, 0.25, 0.5, 1]) {
      const left: number = 1 - share;
      // The rate falls as the square of the time that is left, so its integral is a third of a steady one.
      reads(low, HIT + share * lasts, 20 + 8 * sign * lasts * (1 - left * left * left) / 3, 8 * sign * left * left, "low");
    }
  });

  test("take the time that the acceleration of the joint asks for", (): void => {
    // To be back at the key after 0.5 s takes 4 x 10 / 0.5 = 80 degrees per square second. With 40 it takes 1 s.
    const limited: IAutoMovieStaging = { ...STAGING, bodies: [placeBody("row", createRowRig("row", ["low", "high"], { acceleration: 40 }), {}, true)] };
    const [low] = strike(HIT, new Map([[0, 0]]), limited);
    for (const [second, value, rate] of [[HIT, 15, 0], [2, 18.75, 12.5], [2.5, 23.75, 5], [3, 25, 0]] as const)
      reads(low, second, value, rate, "low");
  });

  test("behind the last key of a moving eased base, slows monotonically from the outgoing rate within the acceleration limit", (): void => {
    // Eased base passes its last key at 0.9 s (share 0.6) and settles around 1.033 s inside a 2.5 s life.
    // An impact slows the joint from its incoming ~375 deg/s down to 60 deg/s.
    const eased: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "struck-eased", end: atMoment("end"),
      bodies: [placeBody("row", createRowRig("row", ["low", "high"], { acceleration: 7200 }), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("turn", 0.7), momentAt("hit", 0.9), momentAt("finish", 1.3), momentAt("end", 2.5),
        {
          type: "base", id: "swing", body: "row", during: spanOf(atMoment("begin"), atMoment("finish")),
          pace: { type: "eased", passes: 0.6 },
          ramp: atMoment("turn"),
          keys: [
            { at: atMoment("turn"), values: [{ of: "low", axis: "turn", value: -130 }] },
            { at: atMoment("hit"), values: [{ of: "low", axis: "turn", value: -70 }] },
          ],
        },
      ],
    };
    const [low] = strike(0.9, new Map([[0, 60]]), eased);
    assert.ok(low);
    reads(low, 0.9, -70, 60, "low at impact");
    for (let i = 1; i <= 40; ++i) {
      const t = 0.9 + (i / 40) * 0.4;
      const rate = evaluateStagedCurve(low, t, 1)[0]!;
      const acc = evaluateStagedCurve(low, t, 2)[0]!;
      assert.ok(rate >= -1e-9 && rate <= 60 + 1e-9, `rate ${rate} at ${t} s must decay monotonically in [0, 60]`);
      assert.ok(Math.abs(acc) <= 7200 + 1e-6, `acceleration ${acc} at ${t} s must stay within 7200`);
    }
    near(evaluateStagedCurve(low, 2.5, 1)[0]!, 0, 1e-9, "low rests at end");
  });
});

/** The curves of both hinges behind an impact that gives them some rates. */
function strike(second: number, rates: ReadonlyMap<number, number>, staging: IAutoMovieStaging = STAGING): readonly (IAutoMovieStagedCurve | null)[] {
  return withTimed(staging, (timed) => {
    const played = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
    assert.ok(played.type === "played");
    const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 0));
    const applied = applyJointImpacts(timed, played.movement, [], step, second, new Map([[0, rates]]));
    assert.ok(applied.success);
    return applied.value.pieces.find(({ body }) => body === 0)!.coordinates;
  });
}

/** A hinge stands at a value and turns at a rate. One without a curve stands at 0. */
function reads(curve: IAutoMovieStagedCurve | null | undefined, second: number, value: number, rate: number, name: string): void {
  near(curve ? evaluateStagedCurve(curve, second)[0]! : 0, value, 1e-9, `${name} at ${second} s`);
  near(curve ? evaluateStagedCurve(curve, second, 1)[0]! : 0, rate, 1e-9, `the rate of ${name} at ${second} s`);
}
