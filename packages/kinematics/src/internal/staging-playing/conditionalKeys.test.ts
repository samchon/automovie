import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { bindPasses } from "../test/bindPasses";
import { drawChain } from "../test/drawChain";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { compileStagingMotion } from "./compileStagingMotion";
import { reportPlayed } from "./reportPlayed";

test.each([false, true])("a catch at zero requires a prior release, released %s", (released) => {
  const held = { of: "joint-1" };
  const release = { of: "joint-2" };
  const zero = { least: 0, most: 0 };
  const rig = drawChain("rig", [{ length: 1 }, { length: 1 }], {
    couplings: [{
      type: "sum", id: "catch", terms: [{ coordinate: held, factor: 1 }], range: zero,
      while: [{ coordinate: held, range: zero }, { coordinate: release, range: zero }],
    }],
  });
  const rows = released ? [[0, 0], [0, 20], [45, 20]] : [[0, 0], [45, 0]];
  const second = rows.length - 1;
  const passes = bindPasses();
  const played = compileStagingMotion({
    passes, continues: null, rig: () => assert.fail("inline rig"),
    staging: {
      ...TRIAL_SETTING, id: "caught", end: atMoment(String(second)),
      bodies: [placeBody("thing", rig, {}, true)],
      statements: [
        ...rows.map((_, i) => momentAt(String(i), i)),
        {
          type: "keys", id: "drive", body: "thing", pace: { type: "keyed" },
          keys: rows.map((row, i) => ({
            at: atMoment(String(i)), values: [{ ...held, value: row[0]! }, { ...release, value: row[1]! }],
          })),
        },
      ],
    },
  });
  assert.ok(played.success);
  const { motion } = played.value;
  const { findings } = reportPlayed(passes, played.value);
  const errors = findings.filter(({ severity }) => severity === "error");
  const state = AutoMovieKinematicsMotionPlaying.state({ motion, second, side: "left" });
  const { sample } = state.value.bodies[0]!;
  assert.ok(sample.type === "present");
  const detail = JSON.stringify({ values: [...sample.values], ties: motion.bodies[0]!.ties, errors });
  assert.ok(Math.abs(sample.values[0]! - (released ? 45 : 0)) <= TRIAL_SETTING.tolerance.angle, detail);
  assert.ok(Math.abs(sample.values[1]! - (released ? 20 : 0)) <= TRIAL_SETTING.tolerance.angle, detail);
  assert.equal(errors.length, released ? 0 : 1, detail);
  if (!released) {
    assert.equal(errors[0]!.kind, "missed", detail);
    assert.match(errors[0]!.reason, /joint-1/, detail);
  }
});
