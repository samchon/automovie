import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITrialReader } from "./ITrialReader";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { atMoment } from "./atMoment";
import { checkCoordinateRanges } from "./checkCoordinateRanges";
import { createRowRig } from "./createRowRig";
import { createTrialReader } from "./createTrialReader";
import { goalOnValue } from "./goalOnValue";
import { momentAt } from "./momentAt";
import { placeBody } from "./placeBody";
import { within } from "./within";

const stage: IAutoMovieStaging = {
  ...TRIAL_SETTING, id: "two-rows", end: atMoment("end"),
  bodies: ["first", "second"].map((id) => placeBody(id, createRowRig(id, ["a", "b"]), {}, true)),
  statements: [
    momentAt("start", 0), momentAt("mid", 1), momentAt("end", 2),
    goalOnValue({ id: "rise", at: atMoment("mid"), body: "first", of: "a", axis: "turn", value: 30, spread: 0 }),
    goalOnValue({ id: "fall", at: atMoment("end"), body: "second", of: "b", axis: "turn", value: -40, spread: 0 }),
  ],
};

test("trial ranges read the same moving coordinates with one playback per sampled second", (): void => {
  const repeated: number[] = [];
  const once: number[] = [];
  const original = createTrialReader(stage, (second) => repeated.push(second));
  const reader = createTrialReader(stage, (second) => once.push(second));
  assert.deepEqual(reader.compiled, original.compiled);
  assert.deepEqual(reader.findings, original.findings);
  assert.deepEqual(reader.warnings, original.warnings);
  const seconds = [0, ...within(0, original.end, 100), original.end];
  const values: Map<string, number> = new Map();
  for (const { id, rig } of original.compiled.motion.bodies)
    for (const { of, axis, least, most } of rig.coordinates)
      for (const second of seconds) {
        const value: number = original.value(id, `${of}.${axis}`, second);
        assert.ok(value >= least - 1e-6 && value <= most + 1e-6);
        values.set(`${id}/${of}.${axis}/${second}`, value);
      }
  assert.equal(values.size, 4 * seconds.length);
  assert.ok(new Set(values.values()).size > 2);
  checkCoordinateRanges({
    ...reader,
    value(id, name, second) {
      const value: number = reader.value(id, name, second);
      const key: string = `${id}/${name}/${second}`;
      assert.equal(value, values.get(key), key);
      assert.ok(values.delete(key));
      return value;
    },
  });
  assert.equal(values.size, 0);
  assert.deepEqual(repeated, [...seconds, ...seconds, ...seconds, ...seconds]);
  assert.deepEqual(once, seconds);
});

test("trial ranges report the first declared violation even when a later coordinate fails earlier", (): void => {
  const reader: ITrialReader = createTrialReader(stage);
  assert.throws(() => checkCoordinateRanges({
    ...reader,
    value(id, name, second) {
      if (id === "first" && name === "a.turn" && second === 2) return 171;
      if (id === "second" && second === 0) return -172;
      return reader.value(id, name, second);
    },
  }), /a\.turn of two-rows at 2: 171/u);
});
