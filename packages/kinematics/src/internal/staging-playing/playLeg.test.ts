import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsStagingOpening } from "../../services/AutoMovieKinematicsStagingOpening";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { AutoMovieKinematicsTouchFinding } from "../../services/AutoMovieKinematicsTouchFinding";
import { addressKey } from "../staging-reading/addressKey";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { openLeg } from "./openLeg";
import { playLeg } from "./playLeg";
import { resolveDemand } from "./resolveDemand";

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

test.each([2, 4])("the last contact round reports a broken bond still holding among %i bodies", (count) => {
  const passes = bindPasses();
  const rig = createBlockRig({ id: "block", half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [] });
  const declared = AutoMovieKinematicsStagingOpening.read({
    passes,
    staging: {
      ...TRIAL_SETTING, id: "breaking", gravity: { x: 0, y: -10, z: 0 }, end: atMoment("end"),
      bodies: [
        placeBody("load", rig),
        placeBody("ceiling", rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 2, z: 0 } } }, true),
        ...Array.from({ length: count - 2 }, (_, i) =>
          placeBody(`aside${i}`, rig, { place: { ...TRIAL_ORIGIN, position: { x: 5 + 3 * i, y: 0, z: 0 } } }, true)),
      ],
      statements: [
        momentAt("begin", 0), momentAt("end", 2),
        { type: "meeting", id: "sticks", during: spanOf(atMoment("begin")),
          a: { bodies: ["load"] }, b: { bodies: ["ceiling"] }, law: { type: "stick", breaks: 1 } },
      ],
    },
    rig: () => { throw new Error("Inline rigs only"); },
  });
  assert.ok(declared.success);
  const { staging, reads } = declared.value;
  const meeting = addressKey(staging.statements.find(({ statement }) => statement.type === "meeting")!.address);
  const leg: AutoMovieKinematicsStepPlaying.ILeg = {
    second: -Infinity, by: null, decided: [], passed: new Map(), curved: new Map(), locks: [],
  };
  const touch: AutoMovieKinematicsTouchFinding.IFoundTouch = {
    ...touchAt(0), meeting,
    a: { ...frameOn(0), transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } },
    b: { ...frameOn(1), transform: { ...TRIAL_ORIGIN, position: { x: 0, y: -1, z: 0 } } },
  };
  const rounds = AutoMovieKinematicsTouchFinding.ROUNDS_OF_BODY * count;
  const play = (used: number) => {
    let opens = 0;
    const result = playLeg({
      passes, staging, reads, leg,
      state: {
        durations: [], limits: new Map(), wanted: [], touches: [touch], counts: new Map([["touches", used]]),
      },
      open: (timed) => {
        ++opens;
        return openLeg({ before: null, timed, requests: timed.requests, leg }).opened;
      },
      ends: () => Infinity,
    });
    assert.ok(result.success);
    return {
      opens,
      until: result.value.state.touches?.[0]?.until,
      open: result.value.played.rounds.filter(({ work }) => work === "meeting"),
    };
  };
  const broken = play(rounds - 1);
  const held = play(rounds);
  assert.deepEqual(broken, { opens: 2, until: 0, open: [] });
  assert.deepEqual(held, {
    opens: 1, until: null,
    open: [{
      work: "meeting", bodies: ["load", "ceiling"], interval: { start: 0, end: 0 },
      rounds, remains: { value: 2, unit: "s" },
    }],
  });
  assert.deepEqual(play(rounds - 1), broken);
  assert.deepEqual(play(rounds), held);
});

test("only a movable end restores an unread straight path before the second clock", () => {
  const drive = createDrive([]);
  const run = (fixed: boolean, selectWays: boolean) => {
    const events: string[] = [];
    const base = bindPasses();
    const passes: AutoMovieKinematicsStepPlaying.IPasses = {
      ...base,
      debit(kind) { if (kind === "attempts") events.push(kind); },
      onFallback() { events.push("fallback"); },
      solveTimes(unit, props) {
        events.push("clock");
        return base.solveTimes(unit, props);
      },
    };
    const opened = AutoMovieKinematicsStagingOpening.read({
      passes,
      staging: {
        ...drive,
        bodies: [drive.bodies[0]!, drive.bodies[2]!],
        statements: [
          momentAt("begin", 0),
          fixed ? momentAt("end", 4) : {
            type: "instant", id: "end", bounds: [{ after: atMoment("begin"), least: 3, most: 5 }],
          },
          drive.statements[3]!,
        ],
      },
      rig: () => assert.fail("Inline rigs only"),
    });
    assert.ok(opened.success);
    const { staging, reads } = opened.value;
    const demand = resolveDemand({ outputs: [{ body: "box" }] }).trace(staging, reads);
    assert.ok(demand);
    assert.ok(demand.unread.includes(2));
    const leg: AutoMovieKinematicsStepPlaying.ILeg = {
      second: -Infinity, by: null, decided: [], passed: new Map(), curved: new Map(), locks: [],
    };
    const result = playLeg({
      passes, staging, reads, demand, leg,
      state: { durations: [], limits: new Map(), wanted: [], counts: new Map() },
      open(timed) {
        events.push("open");
        return openLeg({ before: null, timed, requests: timed.requests, leg }).opened;
      },
      ends: () => Infinity,
    }, [], null, undefined, selectWays);
    assert.ok(result.success);
    const { timed, played, told } = result.value;
    return { events, omitted: timed.unreadWays, output: {
      seconds: timed.schedule.seconds, pieces: played.movement.pieces, told,
    } };
  };
  const fixed = run(true, true);
  assert.ok(fixed.omitted?.has(2));
  // Every opened leg plays a first round, including the two without a restart.
  assert.deepEqual(fixed.events, ["clock", "open", "attempts"]);
  const restored = run(false, true);
  const full = run(false, false);
  assert.equal(restored.omitted, undefined);
  assert.deepEqual(full.events, ["clock", "open", "attempts"]);
  assert.deepEqual(restored.events, ["clock", "attempts", "fallback", "clock", "open", "attempts"]);
  assert.deepEqual(restored.output, full.output);
});

describe("playLeg retiming reuse guard (Rank #3)", (): void => {
  const runWithTouch = (touchSecond: number): {
    readonly renewals: number;
    readonly retimes: number;
    readonly solveCalls: number;
    readonly playCalls: number;
    readonly finalTouches: readonly AutoMovieKinematicsTouchFinding.IFoundTouch[];
    readonly reachedSecond: number;
  } => {
    let solveCalls: number = 0;
    let playCalls: number = 0;
    let renewals = 0;
    let retimes = 0;
    const base: AutoMovieKinematicsStepPlaying.IPasses = bindPasses();
    const passes: AutoMovieKinematicsStepPlaying.IPasses = {
      ...base,
      debit(kind) {
        if (kind === "renewals") ++renewals;
        if (kind === "retimes") ++retimes;
      },
      solveTimes: (unit, props) => {
        assert.equal(retimes, solveCalls);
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
      renewals, retimes,
      solveCalls,
      playCalls,
      finalTouches: played.value.state.touches ?? [],
      reachedSecond: played.value.timed.schedule.seconds[reachedIndex]!,
    };
  };

  test("preserves an early touch across a retime with 2 time settings total (0 extra renew solves), while a dropped touch behind the moved moment adds 1 setting", (): void => {
    // Early touch (0.2 s < initial `reached` 0.5 s) stays valid when `reached` moves later:
    // initial solve (1) + requested retime solve inside playSteps (1) = 2 settings, 2 play calls, 0 extra renew solves!
    const preserved = runWithTouch(0.2);
    assert.ok(preserved.reachedSecond > 0.6, `expected reached to move past 0.5 s, got ${preserved.reachedSecond}`);
    assert.equal(preserved.playCalls, 2);
    assert.equal(preserved.solveCalls, 2);
    assert.deepEqual([preserved.renewals, preserved.retimes], [0, 1]);
    assert.equal(preserved.finalTouches.length, 1);
    assert.equal(preserved.finalTouches[0]!.second, 0.2);

    // Late touch (1.5 s > initial `reached` 0.5 s) is dropped when `reached` moves later:
    // adds exactly +1 time setting for the dropped touch (`solveCalls === 3`), still 2 play calls!
    const dropped = runWithTouch(1.5);
    assert.equal(dropped.reachedSecond, preserved.reachedSecond);
    assert.equal(dropped.playCalls, 2);
    assert.equal(dropped.solveCalls, 3);
    assert.deepEqual([dropped.renewals, dropped.retimes], [1, 2]);
    assert.deepEqual(dropped.finalTouches, []);
  });
});
