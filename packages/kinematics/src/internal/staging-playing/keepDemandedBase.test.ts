import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import type { IPlayedStaging } from "./IPlayedStaging";
import { compileStagingMotion } from "./compileStagingMotion";
import { reportPlayed } from "./reportPlayed";

test("a demanded base keeps only independent edits after reading the new rigs and clock", () => {
  const demand = { outputs: [{ body: "left", channels: ["hub"], links: [] }] };
  const names = ["left", "right"];
  const stage = (other: number, own = 11, peak = 1, fixed = true): IAutoMovieStaging => ({
    ...TRIAL_SETTING, id: "pair", end: atMoment("end"),
    bodies: names.map((body, i) => placeBody(body, createRowRig(body, ["hub"]), {}, i === 0 || fixed)),
    statements: [
      momentAt("start", 0), momentAt("top", peak), momentAt("end", 2),
      ...names.map((body, i) => baseOf("turn-" + body, body, spanOf(atMoment("start"), atMoment("end")),
        ["start", "top", "end"].map((at, key) => ({
          at: atMoment(at), values: [{ of: "hub", axis: "turn", value: key === 1 ? (i ? other : own) : 0, rate: 0 }],
        })))),
    ],
  });
  const run = (staging: IAutoMovieStaging, before?: IPlayedStaging) => {
    const calls = { lay: 0, check: 0, write: 0 };
    const core = bindPasses();
    const passes: AutoMovieKinematicsStepPlaying.IPasses = {
      ...core,
      layBase: (...args) => { ++calls.lay; return core.layBase(...args); },
      checkBase: (...args) => { ++calls.check; return core.checkBase(...args); },
      writeMotion: (...args) => { ++calls.write; return core.writeMotion(...args); },
    };
    const result = compileStagingMotion({
      passes, staging, demand, continues: null, ...(before && { before }),
      rig: () => assert.fail("Inline rig."),
    });
    assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
    return { calls, value: result.value };
  };
  const prior = run(stage(12)).value;
  const outside = (before?: IPlayedStaging) => compileStagingMotion({
    passes: bindPasses(), staging: stage(190), demand, continues: null, ...(before && { before }),
    rig: () => assert.fail("Inline rig."),
  });
  const bad = outside(prior);
  const independent = outside();
  assert.equal(bad.success, independent.success);
  assert.deepEqual(bad.value?.motion, independent.value?.motion);
  assert.deepEqual(bad.warnings, independent.warnings);
  if (!bad.success && !independent.success) assert.deepEqual(bad.errors, independent.errors);
  for (const [declaration, keep] of [
    [stage(14), true], [stage(12, 13), false], [stage(14, 11, 0.9), false], [stage(14, 11, 1, false), false],
  ] as const) {
    const warm = run(declaration, prior);
    const fresh = run(declaration);
    assert.deepEqual(warm.calls, keep ? { lay: 0, check: 0, write: 0 } : fresh.calls);
    assert.deepEqual(warm.value.motion, fresh.value.motion);
    assert.deepEqual(warm.value.timed, fresh.value.timed);
    assert.deepEqual(warm.value.findings, fresh.value.findings);
    assert.deepEqual(reportPlayed(bindPasses(), warm.value), reportPlayed(bindPasses(), fresh.value));
  }
});
