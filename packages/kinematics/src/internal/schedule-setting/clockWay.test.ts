import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { boundKeys } from "./boundKeys";
import { boundPieces } from "./boundPieces";
import { clockWay } from "./clockWay";
import { decidingSeconds } from "./decidingSeconds";

test("a clock over one statement knows which moments its bounds put before, on and behind it", (): void => {
  const { staging } = timeStaging({
    ...TRIAL_SETTING, id: "clock", end: atMoment("end"),
    bodies: [placeBody("body", createRowRig("body", []))],
    statements: [
      momentAt("begin", 0), momentAt("early", 1), momentAt("from", 2), momentAt("also", 2), momentAt("to", 4),
      // Nobody says whether it comes before the end of the way.
      { type: "instant", id: "loose", bounds: [{ after: atMoment("from"), least: 1, most: 9 }] },
      momentAt("end", 20),
      baseOf("moves", "body", spanOf(atMoment("from"), atMoment("to")), [], {
        root: { in: TRIAL_WORLD, keys: [{ at: atMoment("from"), place: TRIAL_ORIGIN }] },
      }),
    ],
  });
  const way: number = staging.statements.findIndex(({ statement }) => statement.type === "base");
  const { seconds } = clockWay(staging, way);
  const on = (id: string): number => seconds[staging.statements.find(({ statement }) => statement.id === id)!.from]!;
  assert.deepEqual(
    ["begin", "early", "from", "also", "to", "loose", "end"].map(on),
    [-1, -1, 0, 0, 1, 2, 2],
  );
  const { from, to } = staging.statements[way]!;
  for (const share of [0, 0.5, 1]) {
    const reversed = clockWay({
      ...staging,
      moments: [...staging.moments, { ...staging.moments[from]!, second: null, between: { from: to, to: from, share } }],
    }, way);
    assert.deepEqual(reversed.seconds.slice(0, -1), seconds);
    assert.equal(reversed.seconds.at(-1), share === 0 ? 1 : share === 1 ? 0 : 2);
  }
});

test("an exact key wins over a later key at the edge of the time tolerance", () => {
  for (const begin of [0, 1]) {
    const result = boundPieces({
      statement: 17,
      curve: {
        kind: "scalar", width: 1, times: Float64Array.of(0, 0.001, 0.01),
        coefficients: Float64Array.of(0, 0, 6e7, -4e10, 20, 0, 0, 0),
      },
      begin, moments: Int32Array.of(0, 1, 2, 3),
      seconds: Float64Array.of(begin, begin + 0.001, begin + 0.001, begin + 0.01),
      tolerance: 0.001,
      limit: { type: "limit", body: "arm", part: "flex", field: "speed", limit: { value: 100, unit: "deg/s" } },
    });
    assert.deepEqual(result.map(({ bound }) => [bound.from, bound.to]), [[0, 2]]);
    assert.ok(Math.abs(result[0]!.bound.least - 0.3) < 1e-12);
  }
});

test("clockWay.prepare reuses the declaration order across statements with zero repeated duration scans", (): void => {
  const { staging } = timeStaging({
    ...TRIAL_SETTING, id: "clock-reuse", end: atMoment("end"),
    bodies: [placeBody("body", createRowRig("body", []))],
    statements: [
      momentAt("begin", 0), momentAt("m1", 1), momentAt("m2", 2), momentAt("m3", 3), momentAt("end", 5),
      baseOf("w1", "body", spanOf(atMoment("begin"), atMoment("m1")), [], { root: { in: TRIAL_WORLD, keys: [{ at: atMoment("begin"), place: TRIAL_ORIGIN }] } }),
      baseOf("w2", "body", spanOf(atMoment("m1"), atMoment("m2")), [], { root: { in: TRIAL_WORLD, keys: [{ at: atMoment("m1"), place: TRIAL_ORIGIN }] } }),
      baseOf("w3", "body", spanOf(atMoment("m2"), atMoment("m3")), [], { root: { in: TRIAL_WORLD, keys: [{ at: atMoment("m2"), place: TRIAL_ORIGIN }] } }),
    ],
  });
  let durationReads: number = 0;
  const counted = {
    ...staging,
    get durations() {
      ++durationReads;
      return staging.durations;
    },
  };
  const prepared = clockWay.prepare(counted);
  assert.equal(durationReads, 1);
  for (const id of ["w1", "w2", "w3"]) {
    const index: number = staging.statements.findIndex(({ statement }) => statement.id === id);
    assert.deepEqual(clockWay(counted, index, prepared), clockWay(staging, index));
  }
  assert.equal(durationReads, 1);
});

test("boundKeys solves feasible straight fastest key segments directly without invoking timeWay", (): void => {
  const rig = createRowRig("arm", ["h0"]);
  for (const midRate of [0, undefined]) {
    const { staging } = timeStaging({
      ...TRIAL_SETTING, id: "fast-keys", end: atMoment("end"),
      bodies: [placeBody("arm", rig, {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("mid", 2), momentAt("end", 6),
        {
          type: "keys", id: "swing", body: "arm", pace: { type: "fastest", speed: 60, acceleration: 30 },
          keys: [
            { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: 0 }] },
            { at: atMoment("mid"), values: [{ of: "h0", axis: "turn", value: 30, ...(midRate === undefined ? {} : { rate: midRate }) }] },
            { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: 240 }] },
          ],
        },
      ],
    });
    let timeWayCalls: number = 0;
    const passes = bindPasses();
    const bounds = boundKeys({
      tell: passes.tell,
      timeWay: (unit, props) => {
        ++timeWayCalls;
        return passes.timeWay(unit, props);
      },
    }, staging);
    assert.equal(timeWayCalls, 0);
    assert.equal(bounds.length, 2);
    const passSpeed: number = midRate === 0 ? 0 : Math.sqrt(2 * 30 * 30);
    const ref1 = AutoMovieKinematicsPathTiming.time({
      along: [{ curve: { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 30, 0, 0) }, speed: null, acceleration: null, braking: null, jerk: null, limit: null }],
      pace: { type: "fastest", speed: 60, acceleration: 30 }, start: 0, end: passSpeed / 30, duration: null, marks: [], rests: [], tolerance: TRIAL_SETTING.tolerance.time,
    });
    const ref2 = AutoMovieKinematicsPathTiming.time({
      along: [{ curve: { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 210, 0, 0) }, speed: null, acceleration: null, braking: null, jerk: null, limit: null }],
      pace: { type: "fastest", speed: 60, acceleration: 30 }, start: passSpeed / 210, end: 0, duration: null, marks: [], rests: [], tolerance: TRIAL_SETTING.tolerance.time,
    });
    assert.ok(ref1.success && ref2.success);
    assert.ok(Math.abs(bounds[0]!.bound.least - ref1.value.least) < 1e-12);
    assert.ok(Math.abs(bounds[1]!.bound.least - ref2.value.least) < 1e-12);
  }
});

test("decidingSeconds queries only statements touching the asked unknowns", (): void => {
  const extra: IAutoMovieStagingStatement[] = Array.from({ length: 24 }, (_, i) =>
    goalOnValue({ id: `other${i}`, at: atMoment("m1"), body: "other", of: "h0", axis: "turn", value: i + 1, spread: 0 }),
  );
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "indexed-deciding", end: atMoment("end"),
    bodies: [
      placeBody("asked", createRowRig("asked", ["h0"]), {}, true),
      placeBody("other", createRowRig("other", ["h0"]), {}, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("m1", 1), momentAt("m2", 2), momentAt("end", 4),
      goalOnValue({ id: "mine", at: atMoment("m2"), body: "asked", of: "h0", axis: "turn", value: 15, spread: 0 }),
      ...extra,
    ],
  });
  let statementReads: number = 0;
  const counted = {
    ...timed,
    staging: {
      ...timed.staging,
      statements: timed.staging.statements.map((one) => new Proxy(one, {
        get(target, prop, receiver) {
          if (prop === "statement") ++statementReads;
          return Reflect.get(target, prop, receiver);
        },
      })),
    },
  };
  const seconds = decidingSeconds(counted, [{ body: 0, root: false, coordinates: Int32Array.of(0) }]);
  assert.deepEqual(seconds, [2]);
  assert.ok(statementReads <= 2, `expected indexed reads <= 2, got ${statementReads}`);
});
