import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITrialReader } from "../test/trial/ITrialReader";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createTrialReader } from "../test/trial/createTrialReader";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

/** An unbounded channel starts at 7 and gains 8 units per second between ramps. */
function run(ramp: number, tolerance?: number): ITrialReader {
  const rig: IAutoMovieRig = {
    ...createBlockRig({ id: "lamp", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
    channels: [{ id: "glow", unit: "1", range: null, rest: 7, ...(tolerance === undefined ? {} : { tolerance }) }],
  };
  return createTrialReader({
    ...TRIAL_SETTING, id: "light", end: atMoment("end"), bodies: [placeBody("lamp", rig, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", 4),
      {
        type: "path", id: "shine", during: spanOf(atMoment("begin"), atMoment("end")),
        pace: { type: "even", ramp }, course: { type: "rate", coordinate: { body: "lamp", of: "glow" }, rate: 8 },
      },
    ],
  });
}

describe("An unbounded channel running at a rate", (): void => {
  test("a constant rate needs no allowance and plays the entire interval", (): void => {
    const reader = run(0);
    assert.equal(reader.end, 4);
    assert.deepEqual(reader.findings, []);
    assert.deepEqual(reader.warnings, []);
    for (const t of [0, 1, 2, 3, 4]) {
      assert.equal(reader.value("lamp", "glow.null", t), 7 + 8 * t);
      assert.equal(reader.rate("lamp", "glow.null", t, t === 4 ? "left" : "right"), 8);
    }
  });

  test("ramp warnings keep the rate source and the usable motion", (): void => {
    for (const tolerance of [undefined, Number.MIN_VALUE, 0.01]) {
      const reader = run(1, tolerance);
      assert.deepEqual(reader.findings, []);
      assert.equal(reader.end, 4);
      assert.deepEqual(reader.warnings.map((text) => {
        const { kind, value, segments, producer } = JSON.parse(text);
        return [kind, value, segments, producer];
      }), tolerance === 0.01 ? [] : [
        [tolerance === undefined ? "missing" : "missed", tolerance ?? 0,
          ["statements", 2, "course", "rate"], "AutoMovieKinematicsPathTiming.integrate"],
      ]);
      for (const [t, expected] of [7, 11, 19, 27, 31].entries()) {
        assert.equal(reader.value("lamp", "glow.null", t), expected);
        const speed: number = reader.rate("lamp", "glow.null", t, t === 4 ? "left" : "right");
        assert.ok(Math.abs(speed - (t === 0 || t === 4 ? 0 : 8)) <= 8 * Number.EPSILON);
      }
    }
  });

  test("a duration conflict precedes the ramp and approximation warnings", (): void => {
    const reader = run(3);
    assert.deepEqual(reader.findings.map((text) => JSON.parse(text).kind), ["conflict"]);
    assert.deepEqual(reader.warnings.map((text) => {
      const { kind, value, segments } = JSON.parse(text);
      return [kind, value, segments];
    }), [["missed", 3, ["statements", 2, "pace", "ramp"]], ["missing", 0, ["statements", 2, "course", "rate"]]]);
    assert.equal(reader.end, 4);
    assert.equal(reader.value("lamp", "glow.null", 4), 23);
    assert.equal(reader.rate("lamp", "glow.null", 4, "left"), 0);
  });
});
