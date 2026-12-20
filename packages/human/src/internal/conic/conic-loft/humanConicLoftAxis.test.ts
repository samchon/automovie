import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanConicLoftAxis } from "./humanConicLoftAxis";

describe("humanConicLoftAxis", (): void => {
  test("computes rolled at() and jet() derivatives matching finite differences and never re-reads family inputs during evaluation", (): void => {
    const rawCentres: AutoMovieVector3Tuple[] = [
      [0, 0, 0],
      [0, 40, 0],
      [15, 80, 10],
    ];
    const rawHalves: number[] = [12];
    const rawUp: AutoMovieVector3Tuple = [1, 0, 0];
    const rawRollKnots: number[] = [0, 25, 55, 85];
    const rawRollValues: number[] = [0, 0.18, 0.31, 0.12];

    let familyPropReads: number = 0;
    let rollPropReads: number = 0;
    let rollValueReads: number = 0;

    const trackedRoll: IAutoMovieHumanConicLoft.IRoll = new Proxy(
      {
        knots: rawRollKnots,
        values: new Proxy(rawRollValues, {
          get(target: number[], prop: string | symbol): unknown {
            if (typeof prop === "string" && /^\d+$/.test(prop))
              ++rollValueReads;
            return Reflect.get(target, prop);
          },
        }),
      },
      {
        get(
          target: IAutoMovieHumanConicLoft.IRoll,
          prop: string | symbol,
        ): unknown {
          ++rollPropReads;
          return Reflect.get(target, prop);
        },
      },
    );

    const trackedFamily: Pick<
      IAutoMovieHumanConicLoft.IFamily,
      "centres" | "halves" | "up" | "roll" | "native"
    > = new Proxy(
      {
        centres: rawCentres,
        halves: rawHalves,
        up: rawUp,
        roll: trackedRoll,
        native: undefined,
      },
      {
        get(
          target: Pick<
            IAutoMovieHumanConicLoft.IFamily,
            "centres" | "halves" | "up" | "roll" | "native"
          >,
          prop: string | symbol,
        ): unknown {
          ++familyPropReads;
          return Reflect.get(target, prop);
        },
      },
    );

    const axis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(trackedFamily);
    assert.ok(axis.jet !== undefined);

    // Zero outer input reads across interleaved forward/reversed `at()` and
    // `jet()` calls. Blind-spot note (work-count-tests.md): because
    // `humanConicLoftAxis` snapshots `roll` and delegates `base` to
    // `AutoMovieGeometryViewAxis.jointed`, these outer Proxy counters prove
    // snapshot isolation and zero outer re-reads, not internal core axis reads.
    familyPropReads = 0;
    rollPropReads = 0;
    rollValueReads = 0;
    for (let i: number = 0; i < 50; ++i) {
      const sForward: number = (i * 80) / 49;
      const sReverse: number = ((49 - i) * 80) / 49;
      axis.at(sForward);
      axis.jet!(sReverse);
      axis.at(sReverse);
      axis.jet!(sForward);
    }
    assert.strictEqual(
      familyPropReads,
      0,
      "axis.at / axis.jet must not re-read family properties after prepare",
    );
    assert.strictEqual(
      rollPropReads,
      0,
      "axis.at / axis.jet must not re-read family.roll properties after prepare",
    );
    assert.strictEqual(
      rollValueReads,
      0,
      "axis.at / axis.jet must not re-read original roll.values array after prepare",
    );

    // Verify jet first/second derivatives against central differences of at().
    const s0: number = 42.5;
    const h: number = 1e-4;
    const fMinus: IAutoMovieLoftSectionFrame = axis.at(s0 - h);
    const fCenter: IAutoMovieLoftSectionFrame = axis.at(s0);
    const fPlus: IAutoMovieLoftSectionFrame = axis.at(s0 + h);
    const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet!(s0);
    assert.ok(jet !== null);
    for (let k: number = 0; k < 3; ++k) {
      assert.ok(Math.abs(jet.value.u[k]! - fCenter.u[k]!) <= 1e-12);
      assert.ok(Math.abs(jet.value.v[k]! - fCenter.v[k]!) <= 1e-12);
      const fdU1: number = (fPlus.u[k]! - fMinus.u[k]!) / (2 * h);
      const fdV1: number = (fPlus.v[k]! - fMinus.v[k]!) / (2 * h);
      const fdU2: number =
        (fPlus.u[k]! - 2 * fCenter.u[k]! + fMinus.u[k]!) / (h * h);
      const fdV2: number =
        (fPlus.v[k]! - 2 * fCenter.v[k]! + fMinus.v[k]!) / (h * h);
      assert.ok(Math.abs(jet.first.u[k]! - fdU1) <= 1e-6, `u1[${k}]`);
      assert.ok(Math.abs(jet.first.v[k]! - fdV1) <= 1e-6, `v1[${k}]`);
      assert.ok(Math.abs(jet.second.u[k]! - fdU2) <= 1e-3, `u2[${k}]`);
      assert.ok(Math.abs(jet.second.v[k]! - fdV2) <= 1e-3, `v2[${k}]`);
    }

    // Mutating original roll arrays after prepare must not alter axis.at().
    rawRollValues[1] = 10;
    const afterMutation: IAutoMovieLoftSectionFrame = axis.at(s0);
    assert.deepStrictEqual(afterMutation.u, fCenter.u);
    assert.deepStrictEqual(afterMutation.v, fCenter.v);
  });
});
