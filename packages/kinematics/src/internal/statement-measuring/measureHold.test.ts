import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { StatementAsk } from "./StatementAsk";
import { measureHold } from "./measureHold";
import { prepareGround } from "./prepareGround";
import { relateHold } from "./relateHold";
import { sweepScene } from "./sweepScene";

describe("measureHold cached kept-moment diagnostic preservation", (): void => {
  const buildScenes = (ask: Extract<StatementAsk, { readonly type: "hold" }>) => {
    const rigA = createBlockRig({ id: "a", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const rigB = createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "measure-hold-diag",
      end: atMoment("end"),
      bodies: [
        placeBody("a", rigA, { place: TRIAL_ORIGIN }, false),
        placeBody("b", rigB, { place: TRIAL_ORIGIN }, false),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    };
    const timed = timeStaging(staging);
    const ground = prepareGround(
      {
        staging: timed.staging,
        second: 1,
        side: "right",
        seconds: timed.schedule.seconds,
        kept: [],
        ways: [],
        moved: [],
        solids: null,
        bases: null,
      },
      [],
    );
    const poseAt = (x: number, y: number, z: number) => ({
      bodies: [
        { body: 0, root: TRIAL_ORIGIN, values: new Float64Array(0), velocity: null, rates: null },
        {
          body: 1,
          root: { position: { x, y, z }, rotation: TRIAL_ORIGIN.rotation },
          values: new Float64Array(0),
          velocity: null,
          rates: null,
        },
      ],
    });
    // The fixture supplies its own hold, so sweep its two frames instead of an empty plan.
    const requested = { ...ground, asks: new Map([[0, [ask]]]) };
    const currentScene = sweepScene(requested, poseAt(1, 2, 3), []);
    const keptScene = sweepScene(requested, poseAt(0.25, 0.5, 0.75), []);
    return { currentScene, keptScene };
  };

  test("replays cached relateHold findings with exact multiplicity when multiple directions reuse the same kept moment", (): void => {
    const ask: Extract<StatementAsk, { readonly type: "hold" }> = {
      type: "hold",
      a: { type: "fixed", body: 0, link: 0, site: -1, transform: TRIAL_ORIGIN },
      b: { type: "fixed", body: 1, link: 0, site: -1, transform: TRIAL_ORIGIN },
      surfaces: null,
      directions: [
        { type: "kept", moment: 0 },
        { type: "kept", moment: 0 },
        { type: "kept", moment: 0 },
        null,
        null,
        null,
      ],
      tolerance: TRIAL_SETTING.tolerance,
    };
    const { currentScene, keptScene } = buildScenes(ask);
    // Break body 1 on the kept scene so `relateHold(brokenKept, ask, null)` emits a deterministic error finding.
    const brokenKept: IMeasuringScene = {
      ...keptScene,
      placing: {
        ...keptScene.placing,
        links: [keptScene.placing.links[0]!, null],
      },
    };

    const singleCheck = relateHold(brokenKept, ask, null);
    assert.equal(singleCheck.success, false);
    assert.equal(singleCheck.errors.length, 1);
    assert.equal(singleCheck.errors[0]!.value, 1);

    const sceneWithBrokenKept: IMeasuringScene = {
      ...currentScene,
      heldValues: new Map(),
      kept: new Map([[0, brokenKept]]),
    };
    const findings: StagedFinding[] = [];
    const rows = measureHold(sceneWithBrokenKept, ask, 0, findings);
    assert.equal(rows.length, 0);
    // All 3 axes (`x`, `y`, `z`) read moment 0, so cached findings must be replayed 3 times in order.
    assert.deepEqual(findings, [
      ...singleCheck.errors,
      ...singleCheck.errors,
      ...singleCheck.errors,
    ]);
    const again: StagedFinding[] = [];
    assert.deepEqual(measureHold({ ...sceneWithBrokenKept }, ask, 0, again), []);
    assert.deepEqual(again, findings);
    assert.equal(sceneWithBrokenKept.heldValues!.get(ask)!.size, 1);
    const restored = { ...sceneWithBrokenKept, kept: new Map([[0, keptScene]]) };
    const fresh: StagedFinding[] = [];
    assert.equal(measureHold(restored, ask, 0, fresh).length, 3);
    assert.deepEqual(fresh, []);
    assert.equal(sceneWithBrokenKept.heldValues!.get(ask)!.size, 2);
  });

  test("preserves exact kept values across repeated directions and surface origin reuse", (): void => {
    const ask: Extract<StatementAsk, { readonly type: "hold" }> = {
      type: "hold",
      a: { type: "fixed", body: 0, link: 0, site: -1, transform: TRIAL_ORIGIN },
      b: { type: "fixed", body: 1, link: 0, site: -1, transform: TRIAL_ORIGIN },
      surfaces: { from: 0, height: null, rolls: null },
      directions: [
        { type: "kept", moment: 0 },
        { type: "kept", moment: 0 },
        { type: "kept", moment: 0 },
        null,
        null,
        null,
      ],
      tolerance: TRIAL_SETTING.tolerance,
    };
    const { currentScene, keptScene } = buildScenes(ask);
    let reads = 0;
    const counted = new Proxy(keptScene, {
      get(target, key) {
        if (key === "placing") ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const sceneWithKept: IMeasuringScene = {
      ...currentScene,
      heldValues: new Map(),
      kept: new Map([[0, counted]]),
    };
    const findings: StagedFinding[] = [];
    const rows = measureHold(sceneWithKept, ask, 0, findings);
    const once = reads;
    assert.ok(once > 0);
    for (let i = 1; i < 20; ++i)
      assert.deepEqual(measureHold({ ...sceneWithKept }, ask, 0, findings), rows);
    assert.equal(reads, once);
    assert.deepEqual(measureHold(sceneWithKept, { ...ask }, 0, findings), rows);
    assert.equal(reads, 2 * once);
    assert.deepEqual(findings, []);
    assert.equal(rows.length, 3);
    assert.deepEqual(
      rows.map((r) => r.part),
      ["x", "y", "z"],
    );
    // `surfaces.from = 0` shifts x and z by kept[0] and keeps y unshifted (inverted by half-turn about X).
    assert.ok(Math.abs(rows[0]!.asked.least) < 1e-12);
    assert.ok(Math.abs(rows[2]!.asked.least) < 1e-12);
  });
});
