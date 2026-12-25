import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import {
  AutoMovieKinematicsStagingOpening,
  type AutoMovieKinematicsStepPlaying,
  type AutoMovieKinematicsTouchFinding,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { openLeg } from "./openLeg";
import { playLeg } from "./playLeg";
import { registerPasses } from "./registerPasses";

const slowArmRig = (): IAutoMovieRig => ({
  type: "rig",
  id: "slow-arm",
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: [
    { id: "base", mass: null, solids: [] },
    {
      id: "limb",
      mass: { mass: 1, centre: { x: 0.25, y: 0, z: 0 }, moments: { x: 0.01, y: 0.02, z: 0.02 }, products: { x: 0, y: 0, z: 0 } },
      solids: [{
        kind: "box",
        id: "bar",
        material: "steel",
        halfExtents: { x: 0.25, y: 0.03, z: 0.03 },
        transform: { position: { x: 0.25, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
      }],
    },
  ],
  joints: [{
    id: "hinge",
    parent: "base",
    child: "limb",
    frame: TRIAL_ORIGIN,
    motion: {
      type: "axes",
      axes: [{
        id: "turn",
        motion: "turn",
        direction: { x: 0, y: 0, z: 1 },
        range: { least: -90, most: 90 },
        rest: 0,
        // 30 deg/s forces a retime when turning 60 deg from `begin` (0 s) to `reached` (initial least 0.5 s).
        speed: 30,
      }],
    },
  }],
});

const retimeStaging = (): IAutoMovieStaging => ({
  ...TRIAL_SETTING,
  id: "retime-touch-guard",
  end: atMoment("end"),
  bodies: [
    placeBody("arm", slowArmRig(), { place: TRIAL_ORIGIN }, true),
    placeBody(
      "aside",
      createBlockRig({ id: "aside", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
      { place: { position: { x: 5, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
      true,
    ),
  ],
  statements: [
    momentAt("begin", 0),
    {
      type: "instant",
      id: "reached",
      bounds: [{ after: atMoment("begin"), least: 0.5, most: 5 }],
    },
    momentAt("end", 5),
    goalOnValue({
      id: "lift",
      at: atMoment("reached"),
      body: "arm",
      of: "hinge",
      axis: "turn",
      value: 60,
      spread: 0,
    }),
  ],
});

const frameOn = (body: number): IAutoMovieResolvedFrameFixed => ({
  type: "fixed",
  body,
  link: 0,
  site: -1,
  transform: TRIAL_ORIGIN,
});

const touchAt = (second: number): AutoMovieKinematicsTouchFinding.IFoundTouch => ({
  meeting: "meets",
  moment: null,
  second,
  until: null,
  a: frameOn(0),
  b: frameOn(1),
});

describe("playLeg retiming reuse guard (Rank #3)", (): void => {
  const runWithTouch = (touchSecond: number): {
    readonly solveCalls: number;
    readonly playCalls: number;
    readonly finalTouches: readonly AutoMovieKinematicsTouchFinding.IFoundTouch[];
    readonly reachedSecond: number;
  } => {
    const db = createDatabase();
    try {
      const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      let solveCalls: number = 0;
      let playCalls: number = 0;
      const result = read(db, (context) => {
        const base = register(context);
        const passes: AutoMovieKinematicsStepPlaying.IPasses = {
          ...base,
          solveTimes: (unit, props) => {
            ++solveCalls;
            return base.solveTimes(unit, props);
          },
        };
        const declared = AutoMovieKinematicsStagingOpening.read({
          passes,
          staging: retimeStaging(),
          rig: () => { throw new Error("inline rigs only"); },
        });
        assert.ok(declared.success);
        const leg: AutoMovieKinematicsStepPlaying.ILeg = {
          second: -Infinity,
          by: null,
          decided: [],
          passed: new Map(),
          curved: new Map(),
          locks: [],
        };
        const played = playLeg({
          passes,
          staging: declared.value.staging,
          reads: declared.value.reads,
          leg,
          state: {
            durations: [],
            limits: new Map(),
            wanted: [],
            touches: [touchAt(touchSecond)],
            counts: new Map([["touches", 1]]),
          },
          open: (times) => {
            ++playCalls;
            return openLeg({ before: null, timed: times, requests: times.requests, leg }).opened;
          },
          ends: () => Infinity,
        });
        assert.ok(played.success);
        const reachedIndex: number = declared.value.staging.statements.find(
          ({ statement }) => statement.type === "instant" && statement.id === "reached",
        )!.from;
        return {
          finalTouches: played.value.state.touches ?? [],
          reachedSecond: played.value.timed.schedule.seconds[reachedIndex]!,
        };
      });
      return { solveCalls, playCalls, ...result };
    } finally {
      db.close();
    }
  };

  test("preserves an early touch across a retime with 2 time settings total (0 extra renew solves), while a dropped touch behind the moved moment adds 1 setting", (): void => {
    // Early touch (0.2 s < initial `reached` 0.5 s) stays valid when `reached` moves later:
    // initial solve (1) + requested retime solve inside playSteps (1) = 2 settings, 2 play calls, 0 extra renew solves!
    const preserved = runWithTouch(0.2);
    assert.ok(preserved.reachedSecond > 0.6, `expected reached to move past 0.5 s, got ${preserved.reachedSecond}`);
    assert.equal(preserved.playCalls, 2);
    assert.equal(preserved.solveCalls, 2);
    assert.equal(preserved.finalTouches.length, 1);
    assert.equal(preserved.finalTouches[0]!.second, 0.2);

    // Late touch (1.5 s > initial `reached` 0.5 s) is dropped when `reached` moves later:
    // adds exactly +1 time setting for the dropped touch (`solveCalls === 3`), still 2 play calls!
    const dropped = runWithTouch(1.5);
    assert.equal(dropped.reachedSecond, preserved.reachedSecond);
    assert.equal(dropped.playCalls, 2);
    assert.equal(dropped.solveCalls, 3);
    assert.deepEqual(dropped.finalTouches, []);
  });
});
