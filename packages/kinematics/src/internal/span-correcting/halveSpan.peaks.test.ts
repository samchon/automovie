import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { checkMovement } from "../leg-solving/checkMovement";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { ISpanWork } from "./ISpanWork";
import { halveSpan } from "./halveSpan";

test("a missing switch stops both signed peaks without blocking neighbouring switches", () => {
  for (const count of [4, 8]) {
    const times = Array.from({ length: count + 1 }, (_, i) => i);
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "stops", end: atMoment(`t${count}`),
      bodies: [placeBody("dial", createRowRig("dial", ["shaft"], { acceleration: 32 }), {}, true)],
      statements: [
        ...times.map((at) => momentAt(`t${at}`, at)),
        { type: "keys", id: "turn", body: "dial", pace: { type: "eased" },
          keys: times.map((at) => ({
            at: atMoment(`t${at}`), values: [{ of: "shaft", axis: "turn", value: 8 * at, rate: 0 }],
          })) },
      ],
    });
    // Eight degrees from rest to rest in one second fit a triangular
    // speed profile of height 16. The cubic instead reaches +48 and -48.
    const gaps = times.slice(0, -1);
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.from(times),
      coefficients: Float64Array.from(gaps.flatMap((start) => [8 * start, 0, 24, -16])),
    };
    const base = acceptStaged(layBase(timed));
    const piece = { ...base.pieces[0]!, coordinates: [curve] };
    const pieces = [piece];
    const { checked, timing } = acceptStaged(checkMovement(timed, {
      ...base, pieces, led: [], masses: [], corrections: [{ ...piece, place: null, attitude: null }],
    }, null, null));
    assert.deepEqual(timing.findings, []);
    const peaks = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
    assert.equal(peaks.length, 2 * count);
    for (const [i, peak] of peaks.entries()) {
      near(peak.worst, Math.floor((i + 1) / 2), 0, "one-sided peak");
      assert.equal(peak.remains.unit, "deg/s2");
      near(peak.remains.value, i % 2 ? -16 : 16, 0, "signed acceleration excess");
    }
    const interval = { start: 0, end: count };
    const work: ISpanWork = {
      span: {
        interval, violated: interval, worst: 0, seconds: curve.times,
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        statements: Int32Array.of(times.length), violations: Int32Array.from(peaks.keys()),
      },
      knots: times.map((second) => ({
        second, asked: [], parts: [],
        pose: acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, pieces, bodies: [0], second,
          side: second === count ? "left" : "right",
        })),
      })),
      between: [], halved: [], corrections: [], swings: [], findings: [], under: null,
    };
    const divide = (input: ISpanWork, misses = peaks) =>
      halveSpan(input, misses, ["dial"], TRIAL_SETTING.tolerance, undefined, timing.splits);
    // A lock can leave a requested knot out of the solved list.
    const first = divide(work, peaks.slice(2, 4));
    assert.deepEqual(first.work.between, [1.5]);
    assert.deepEqual(first.ended, []);
    const next = divide(first.work);
    assert.deepEqual(next.work.between, gaps.map((start) => start + 0.5));
    assert.equal(next.work.halved.length, count);
    const ended = (start: number) => [16, -16].map((value) => ({
      work: "refinement", bodies: ["dial"], interval: { start, end: start + 1 },
      rounds: 1, remains: { value, unit: "deg/s2" },
    }));
    assert.deepEqual(next.ended, ended(1));
    const done = divide(next.work);
    assert.equal(done.work, next.work);
    assert.deepEqual(done.ended, gaps.flatMap(ended));
  }
});
