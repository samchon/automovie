import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingPhasePose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMovementWriting } from "../../services/AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsReportLocating } from "../../services/AutoMovieKinematicsReportLocating";
import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { playSteps } from "../leg-solving/playSteps";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { acceptStaged } from "../test/acceptStaged";
import { timeStaging } from "../test/trial/timeStaging";
import { auditMotionQuality } from "./auditMotionQuality";
import { fitPhasePose } from "./fitPhasePose";

const IDENTITY_ROT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function yawQuat(deg: number): IAutoMovieQuaternion {
  const half: number = (deg * Math.PI) / 360;
  return { x: 0, y: AutoMovieGeometryMath.sin(half), z: 0, w: AutoMovieGeometryMath.cos(half) };
}

function makeWalkPhasePose(
  support?: IAutoMovieStagingPhasePose["support"],
): IAutoMovieStagingPhasePose {
  const leftStep: IAutoMovieStagingPhasePose.IBeat = {
    weight: 1,
    advance: 1,
    keys: [
      {
        name: "lift",
        phase: 0.5,
        root: { progress: 0.5, offset: { x: 0, y: -0.04, z: 0 } },
        targets: [
          { chain: "right-thigh", site: "right-sole", mode: "plant" },
          { chain: "left-thigh", site: "left-sole", mode: "swing", progress: 0.5, lift: 0.08 },
        ],
      },
      {
        name: "land",
        phase: 1,
        root: { progress: 1, offset: { x: 0, y: -0.05, z: 0 } },
        targets: [
          { chain: "right-thigh", site: "right-sole", mode: "plant" },
          { chain: "left-thigh", site: "left-sole", mode: "plant", progress: 1 },
        ],
      },
    ],
  };
  const rightStep: IAutoMovieStagingPhasePose.IBeat = {
    weight: 1,
    advance: 1,
    keys: [
      {
        name: "lift",
        phase: 0.5,
        root: { progress: 0.5, offset: { x: 0, y: -0.04, z: 0 } },
        targets: [
          { chain: "left-thigh", site: "left-sole", mode: "plant" },
          { chain: "right-thigh", site: "right-sole", mode: "swing", progress: 0.5, lift: 0.08 },
        ],
      },
      {
        name: "land",
        phase: 1,
        root: { progress: 1, offset: { x: 0, y: -0.05, z: 0 } },
        targets: [
          { chain: "left-thigh", site: "left-sole", mode: "plant" },
          { chain: "right-thigh", site: "right-sole", mode: "plant", progress: 1 },
        ],
      },
    ],
  };
  return {
    body: "walker",
    from: "begin",
    end: "end",
    into: "walk",
    ...(support !== undefined ? { support } : {}),
    duration: 2.0,
    travel: 0.6,
    chains: [
      {
        upper: "left-thigh",
        bend: "left-shank",
        end: "left-foot",
        pole: { x: 0, y: 0, z: 1 },
        sites: ["left-sole"],
      },
      {
        upper: "right-thigh",
        bend: "right-shank",
        end: "right-foot",
        pole: { x: 0, y: 0, z: 1 },
        sites: ["right-sole"],
      },
    ],
    repeat: {
      count: 2,
      cycle: [leftStep, rightStep],
    },
  };
}

describe("fitPhasePose", (): void => {
  test("compiles walking on a moving rotating deck with zero foot slip in deck coordinates, joint-limit compliance, zero physics calls, and dependency tracking", (): void => {
    const yawRateDeg: number = 25;
    const deckSpeedX: number = 0.4;
    const deckTfAt = (t: number): IAutoMovieRigidTransform => ({
      position: { x: deckSpeedX * t, y: 0, z: 0 },
      rotation: yawQuat(yawRateDeg * t),
    });

    const duration: number = 2.2;
    const keyCount: number = 11;
    const deckInstants = Array.from({ length: keyCount + 1 }, (_, i) => ({
      type: "instant" as const,
      id: `t${i}`,
      at: { type: "second" as const, second: (duration * i) / keyCount },
    }));
    const deckKeys = deckInstants.map(({ id }, i) => ({
      at: { type: "instant" as const, id },
      place: deckTfAt((duration * i) / keyCount),
    }));

    const staging: IAutoMovieStaging = {
      type: "staging",
      id: "moving-deck-phase-pose",
      tolerance: { distance: 0.005, angle: 1, time: 0.01 },
      gravity: { x: 0, y: 0, z: 0 },
      clearance: null,
      end: { type: "instant", id: `t${keyCount}` },
      bodies: [
        {
          id: "deck",
          rig: GROUND_RIG,
          fixed: false,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT } },
        },
        {
          id: "walker",
          rig: TWO_LEGGED_RIG,
          fixed: false,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 1.42, z: 0 }, rotation: IDENTITY_ROT } },
        },
      ],
      statements: [
        ...deckInstants,
        {
          type: "base",
          id: "deck-move",
          body: "deck",
          during: { type: "interval", from: { type: "instant", id: "t0" }, to: { type: "instant", id: `t${keyCount}` } },
          keys: [],
          root: { keys: deckKeys },
          pace: { type: "keyed" },
        },
        {
          type: "group",
          id: "stride",
          phasePose: makeWalkPhasePose({ type: "body", body: "deck" }),
          statements: [
            { type: "instant", id: "begin", at: { type: "second", second: 0 } },
            { type: "group", id: "walk", statements: [] },
          ],
        },
      ],
    };

    const timed = timeStaging(staging);
    // Verify readStatementUnknowns tracks both walker unknowns and deck support frame.
    const phaseBaseIndex: number = timed.staging.statements.findIndex(
      ({ statement }) => statement.type === "base" && statement.phasePose !== undefined,
    );
    assert.ok(phaseBaseIndex >= 0);
    const phaseReads = timed.reads.statements[phaseBaseIndex]!;
    assert.ok(
      phaseReads.ends.some((e) => e.body === 0 && e.target === true),
      "phasePose base must record moving support deck as a read-only target frame",
    );
    assert.ok(
      phaseReads.unknowns.some((u) => u.body === 1 && u.root === true),
      "phasePose base writing root must record walker root unknown",
    );

    let massCalls: number = 0;
    const played = playSteps(
      {
        ...timed,
        passes: {
          ...timed.passes,
          moveMass: (...args) => {
            ++massCalls;
            return timed.passes.moveMass(...args);
          },
        },
      },
      { durations: [], limits: new Map(), wanted: [], counts: new Map() },
      null,
    );
    assert.equal(played.type, "played");
    assert.equal(massCalls, 0, "phasePose animation must never invoke mass simulation");

    const written = acceptStaged(
      AutoMovieKinematicsMovementWriting.write(played.timed, played.movement, {
        name: "moving-deck-phase-pose",
        loose: [],
        end: duration,
      }),
    );
    const reader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: written }));

    // Verify deck alone vs deck with walker produces bit-identical deck root trajectory.
    const soloDeckStaging: IAutoMovieStaging = {
      ...staging,
      id: "moving-deck-solo",
      bodies: [staging.bodies[0]!],
      statements: staging.statements.slice(0, keyCount + 2),
    };
    const soloTimed = timeStaging(soloDeckStaging);
    const soloPlayed = playSteps(
      soloTimed,
      { durations: [], limits: new Map(), wanted: [], counts: new Map() },
      null,
    );
    assert.equal(soloPlayed.type, "played");
    const soloWritten = acceptStaged(
      AutoMovieKinematicsMovementWriting.write(soloPlayed.timed, soloPlayed.movement, {
        name: "moving-deck-solo",
        loose: [],
        end: duration,
      }),
    );
    const soloReader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: soloWritten }));
    for (let i: number = 0; i <= 22; ++i) {
      const t: number = (duration * i) / 22;
      const side = i === 22 ? "left" : "right";
      const s0 = soloReader.read({ second: t, side }).bodies[0]!;
      const s1 = reader.read({ second: t, side }).bodies[0]!;
      assert.ok(s0.type === "present" && s1.type === "present");
      for (let k: number = 0; k < 7; ++k) {
        assert.ok(
          Object.is(s0.frames[k], s1.frames[k]),
          `deck frame[${k}] mismatch at t=${t}: solo=${s0.frames[k]} vs combined=${s1.frames[k]}`,
        );
      }
    }

    // Find right-foot link index and right-sole local offset on walker rig.
    const walkerRig = timed.staging.bodies[1]!.rig;
    const rightFootIdx: number = walkerRig.links.findIndex(({ id }) => id === "right-foot");
    const rightSoleSite = TWO_LEGGED_RIG.sites!.find(({ id }) => id === "right-sole")!;
    assert.ok(rightFootIdx >= 0 && rightSoleSite.on.type === "link");

    const soleInDeck = (second: number): { readonly x: number; readonly y: number; readonly z: number } => {
      const sample = reader.read({ second, side: "right" });
      const deckBody = sample.bodies[0]!;
      const walkerBody = sample.bodies[1]!;
      assert.ok(deckBody.type === "present" && walkerBody.type === "present");

      // Check all joint limits at this sample.
      for (let c: number = 0; c < walkerRig.coordinates.length; ++c) {
        const meta = walkerRig.coordinates[c]!;
        assert.ok(
          walkerBody.values[c]! >= meta.least - 1e-6 && walkerBody.values[c]! <= meta.most + 1e-6,
          `coordinate ${meta.of} exceeded limits at t=${second}: ${walkerBody.values[c]}`,
        );
      }

      const dF = deckBody.frames;
      const deckTf: IAutoMovieRigidTransform = {
        position: { x: dF[0]!, y: dF[1]!, z: dF[2]! },
        rotation: { x: dF[3]!, y: dF[4]!, z: dF[5]!, w: dF[6]! },
      };
      const o: number = 7 * rightFootIdx;
      const footTf: IAutoMovieRigidTransform = {
        position: { x: walkerBody.frames[o]!, y: walkerBody.frames[o + 1]!, z: walkerBody.frames[o + 2]! },
        rotation: { x: walkerBody.frames[o + 3]!, y: walkerBody.frames[o + 4]!, z: walkerBody.frames[o + 5]!, w: walkerBody.frames[o + 6]! },
      };
      assert.equal(rightSoleSite.on.type, "link");
      const soleWorld = AutoMovieGeometryRigidTransform.prepareCompose(footTf)(rightSoleSite.on.frame);
      const invDeck = AutoMovieGeometryRigidTransform.inverse(deckTf);
      return AutoMovieGeometryRigidTransform.prepareCompose(invDeck)(soleWorld).position;
    };

    // During beat 1 (t in [0, 1.0]), right-sole is planted on the moving turning deck.
    const anchor = soleInDeck(0);
    for (const t of [0.25, 0.5, 0.75, 1.0]) {
      const local = soleInDeck(t);
      const drift: number = AutoMovieGeometryVector3.distance(local, anchor);
      assert.ok(
        drift <= 0.005,
        `planted right-sole slipped on moving deck at t=${t}: drift=${drift} m`,
      );
    }

    // Direct, reverse, shuffled, repeated, and interleaved seek parity vs fresh reader.
    const freshReader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: written }));
    const queryTimes: readonly number[] = [1.85, 0.75, 0.0, 2.2, 0.5, 1.35, 0.75, 2.1, 0.25];
    for (const q of queryTimes) {
      const side = q === 2.2 ? "left" : "right";
      assert.deepEqual(freshReader.read({ second: q, side }), reader.read({ second: q, side }));
    }

    // Reporting and report-locating must accept all phasePose-generated instants and lowered base with zero jump or reference findings.
    const reported = acceptStaged(
      AutoMovieKinematicsStagingReporting.report({
        staging: played.timed.staging,
        schedule: played.timed.schedule,
        motion: written,
        tracks: played.tracks,
        masses: played.movement.masses,
        laid: null,
        rounds: played.rounds,
        assumed: played.assumed,
        held: [],
        untested: [],
      }),
    );
    const located = AutoMovieKinematicsReportLocating.locate({
      report: reported,
      staging,
    });
    assert.equal(
      located.success,
      true,
      `locateReport rejected phasePose statements: ${JSON.stringify(located.success ? [] : located.errors)}`,
    );
  });

  test("honors mid-stride cut on a phasePose walk while keeping moving deck unchanged and zero physics work", (): void => {
    const duration: number = 2.2;
    const cutAt: number = 0.75;
    const staging: IAutoMovieStaging = {
      type: "staging",
      id: "cut-phase-pose",
      tolerance: { distance: 0.005, angle: 1, time: 0.01 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "stop" },
      bodies: [
        {
          id: "deck",
          rig: GROUND_RIG,
          fixed: false,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT } },
        },
        {
          id: "walker",
          rig: TWO_LEGGED_RIG,
          fixed: false,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 1.42, z: 0 }, rotation: IDENTITY_ROT } },
        },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "cutMoment", at: { type: "second", second: cutAt } },
        { type: "instant", id: "stop", at: { type: "second", second: duration } },
        {
          type: "base",
          id: "deck-move",
          body: "deck",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "stop" } },
          pace: { type: "keyed" },
          keys: [],
          root: {
            keys: [
              { at: { type: "instant", id: "start" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT } },
              { at: { type: "instant", id: "stop" }, place: { position: { x: 0.8, y: 0, z: 0 }, rotation: IDENTITY_ROT } },
            ],
          },
        },
        {
          type: "group",
          id: "walk",
          phasePose: makeWalkPhasePose({ type: "body", body: "deck" }),
          statements: [
            { type: "instant", id: "begin", bounds: [{ after: { type: "instant", id: "start" }, least: 0, most: 0 }] },
            { type: "group", id: "walk", until: { type: "instant", id: "cutMoment" }, statements: [] },
          ],
        },
      ],
    };

    const timed = timeStaging(staging);
    const physicsCalls: string[] = [];
    const passes = {
      ...timed.passes,
      moveMass: (...args: Parameters<typeof timed.passes.moveMass>) => {
        physicsCalls.push("moveMass");
        return timed.passes.moveMass(...args);
      },
      fly: (...args: Parameters<typeof timed.passes.fly>) => {
        physicsCalls.push("fly");
        return timed.passes.fly(...args);
      },
      simulateLoose: (...args: Parameters<typeof timed.passes.simulateLoose>) => {
        physicsCalls.push("simulateLoose");
        return timed.passes.simulateLoose(...args);
      },
    };
    const played = playSteps(
      { ...timed, passes },
      { durations: [], limits: new Map(), wanted: [], counts: new Map() },
      null,
    );
    assert.equal(played.type, "played");
    assert.deepEqual(physicsCalls, [], "cut phasePose walk must perform zero physics calls");
    const written = acceptStaged(
      AutoMovieKinematicsMovementWriting.write(played.timed, played.movement, {
        name: "cut-phase-pose",
        loose: [],
        end: duration,
      }),
    );
    const reader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: written }));
    // Exact start pose preserved at t = 0.
    const s0 = reader.read({ second: 0, side: "right" });
    assert.equal(s0.bodies[1]!.type, "present");
    if (s0.bodies[1]!.type === "present") {
      assert.ok(Math.abs(s0.bodies[1]!.frames[1]! - 1.42) < 1e-9);
    }
    // After the cut instant, the walker comes to rest while the deck keeps moving linearly to x = 0.8.
    const sCut = reader.read({ second: 1.5, side: "right" });
    const sEnd = reader.read({ second: duration, side: "left" });
    assert.equal(sCut.bodies[0]!.type, "present");
    assert.equal(sEnd.bodies[0]!.type, "present");
    if (sCut.bodies[0]!.type === "present" && sEnd.bodies[0]!.type === "present") {
      assert.ok(Math.abs(sEnd.bodies[0]!.frames[0]! - 0.8) < 1e-6);
      assert.ok(sEnd.bodies[0]!.frames[0]! > sCut.bodies[0]!.frames[0]! + 0.1);
    }
  });

  test("reports missing chain links, honors sparse relative/clamped channels with slopes, reach orientation, and incoming state", (): void => {
    const baseStaging: IAutoMovieStaging = {
      type: "staging",
      id: "direct-fit-phase-pose",
      tolerance: { distance: 0.005, angle: 1, time: 0.01 },
      gravity: { x: 0, y: 0, z: 0 },
      clearance: null,
      end: { type: "instant", id: "end" },
      bodies: [
        {
          id: "walker",
          rig: TWO_LEGGED_RIG,
          fixed: false,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 1.42, z: 0 }, rotation: IDENTITY_ROT } },
        },
      ],
      statements: [
        { type: "instant", id: "begin", at: { type: "second", second: 0 } },
        { type: "instant", id: "mid", at: { type: "second", second: 0.5 } },
        { type: "instant", id: "end", at: { type: "second", second: 1.0 } },
      ],
    };
    const timed = timeStaging(baseStaging);
    const rig = timed.staging.bodies[0]!.rig;
    const kneeCoordIdx: number = rig.coordinates.findIndex(({ of }) => of === "left-shank");
    assert.ok(kneeCoordIdx >= 0);
    const kneeMeta = rig.coordinates[kneeCoordIdx]!;

    const incomingValues = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    incomingValues[kneeCoordIdx] = 10;
    const incomingRoot: IAutoMovieRigidTransform = {
      position: { x: 2.0, y: 1.38, z: -1.0 },
      rotation: IDENTITY_ROT,
    };

    const findings: StagedFinding[] = [];
    const fitted = fitPhasePose({
      staging: timed.staging,
      body: 0,
      order: 0,
      name: "direct-phase",
      interval: { start: 0, end: 1.0 },
      ramp: 0,
      keySeconds: [0.5, 1.0],
      axes: null,
      supportFrame: null,
      incomingRoot,
      incomingValues,
      findings,
      phasePose: {
        writesRoot: true,
        chains: [
          { upper: "missing-thigh", bend: "left-shank", end: "left-foot", pole: { x: 0, y: 0, z: 1 }, sites: ["left-sole"] },
          { upper: "right-thigh", bend: "right-shank", end: "right-foot", pole: { x: 0, y: 0, z: 1 }, sites: ["right-sole"] },
        ],
        keys: [
          {
            name: "mid",
            at: { type: "instant", id: "mid" },
            beatDuration: 0.5,
            stationStart: 0,
            advanceUnit: 0.4,
            root: { progress: 0.5, offset: { x: 0, y: -0.02, z: 0 } },
            channels: [
              { of: "left-shank", ...(kneeMeta.axis !== null ? { axis: kneeMeta.axis } : {}), value: 15, relative: true, slope: 10 },
            ],
            targets: [
              { chain: "right-thigh", site: "right-sole", mode: "reach", progress: 0.5, offset: { x: 0, y: 0.04, z: 0 }, pitch: 10, roll: 5, yaw: -5 },
            ],
          },
          {
            name: "end",
            at: { type: "instant", id: "end" },
            beatDuration: 0.5,
            stationStart: 0,
            advanceUnit: 0.4,
            root: { progress: 1 },
            channels: [
              { of: "left-shank", ...(kneeMeta.axis !== null ? { axis: kneeMeta.axis } : {}), value: 9999, relative: false },
            ],
            targets: [
              { chain: "right-thigh", site: "right-sole", mode: "plant", progress: 1 },
            ],
          },
        ],
      },
    });

    // Missing chain link emits a structured "reference" finding while valid chains still compile.
    assert.equal(findings.length, 1);
    assert.equal(findings[0]!.kind, "reference");
    assert.ok(fitted.place !== null && fitted.attitude !== null);
    // Spec 0 preserves incomingRoot exactly.
    assert.deepEqual(fitted.place.keys[0]!.value, [2.0, 1.38, -1.0]);
    const kneeTrack = fitted.coordinates.get(kneeCoordIdx);
    assert.ok(kneeTrack !== undefined);
    // Spec 0 keeps incoming value (10); spec 1 applies relative (+15 -> 25) with slope/beatDuration = 20; spec 2 clamps 9999 -> kneeMeta.most.
    assert.equal(kneeTrack.keys[0]!.value[0], 10);
    assert.equal(kneeTrack.keys[1]!.value[0], Math.min(kneeMeta.most, Math.max(kneeMeta.least, 25)));
    assert.deepEqual(kneeTrack.keys[1]!.rate, [20]);
    assert.equal(kneeTrack.keys.at(-1)!.value[0], kneeMeta.most);
  });

  test("climbs uneven stairs with smooth pelvis roll distribution, exact foothold height arrival, zero knee pops, zero foot slide, aim tracking, and arbitrary-seek parity", (): void => {
    const stepRise: number = 0.16;
    const rollLimitDeg: number = 9;
    const aimTargetWorld = { x: -0.6, y: 1.9, z: 2.2 };
    const duration: number = 2.4;

    const makeStairBeat = (
      stanceSide: "left" | "right",
      swingSide: "left" | "right",
    ): IAutoMovieStagingPhasePose.IBeat => ({
      weight: 1,
      advance: 1,
      elevation: stepRise,
      keys: [
        {
          name: "lift",
          phase: 0.5,
          root: { progress: 0.5, offset: { x: 0, y: -0.04, z: 0 } },
          targets: [
            { chain: `${stanceSide}-thigh`, site: `${stanceSide}-sole`, mode: "plant" },
            { chain: `${swingSide}-thigh`, site: `${swingSide}-sole`, mode: "swing", progress: 0.5, lift: 0.08 },
          ],
          aims: [
            {
              link: "upper-arm",
              target: aimTargetWorld,
              forward: { x: 0, y: -1, z: 0 },
              up: { x: 0, y: 0, z: 1 },
              pole: { x: 0, y: 1, z: 0 },
              offset: { x: 0.02, y: -0.1, z: 0.01 },
            },
          ],
        },
        {
          name: "land",
          phase: 1,
          root: { progress: 1, offset: { x: 0, y: -0.05, z: 0 } },
          targets: [
            { chain: `${stanceSide}-thigh`, site: `${stanceSide}-sole`, mode: "plant" },
            { chain: `${swingSide}-thigh`, site: `${swingSide}-sole`, mode: "plant", progress: 1 },
          ],
          aims: [
            {
              link: "upper-arm",
              target: aimTargetWorld,
              forward: { x: 0, y: -1, z: 0 },
              up: { x: 0, y: 0, z: 1 },
              pole: { x: 0, y: 1, z: 0 },
              offset: { x: 0.02, y: -0.1, z: 0.01 },
            },
          ],
        },
      ],
    });

    const staging: IAutoMovieStaging = {
      type: "staging",
      id: "stair-climb-phase-pose",
      tolerance: { distance: 0.005, angle: 1, time: 0.01 },
      gravity: { x: 0, y: 0, z: 0 },
      clearance: null,
      end: { type: "instant", id: "stop" },
      bodies: [
        {
          id: "ground",
          rig: GROUND_RIG,
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT } },
        },
        {
          id: "walker",
          rig: TWO_LEGGED_RIG,
          fixed: false,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 1.42, z: 0 }, rotation: IDENTITY_ROT } },
        },
      ],
      statements: [
        { type: "instant", id: "stop", at: { type: "second", second: duration } },
        {
          type: "group",
          id: "climb",
          phasePose: {
            body: "walker",
            from: "begin",
            end: "end",
            into: "steps",
            support: { type: "body", body: "ground" },
            duration,
            travel: 0.9,
            pelvisRollLimitDeg: rollLimitDeg,
            blendOut: 0.25,
            chains: [
              {
                upper: "left-thigh",
                bend: "left-shank",
                end: "left-foot",
                pole: { x: 0, y: 0, z: 1 },
                sites: ["left-sole"],
              },
              {
                upper: "right-thigh",
                bend: "right-shank",
                end: "right-foot",
                pole: { x: 0, y: 0, z: 1 },
                sites: ["right-sole"],
              },
            ],
            repeat: {
              count: 3,
              cycle: [
                makeStairBeat("right", "left"),
                makeStairBeat("left", "right"),
              ],
            },
          },
          statements: [
            { type: "instant", id: "begin", at: { type: "second", second: 0 } },
            { type: "group", id: "steps", statements: [] },
          ],
        },
      ],
    };

    const timed = timeStaging(staging);
    // Verify readSources includes upper-arm aim link coordinates in phasePose unknowns.
    const walkerRig = timed.staging.bodies[1]!.rig;
    const upperArmLink: number = walkerRig.links.findIndex(({ id }) => id === "upper-arm");
    assert.ok(upperArmLink >= 0);
    const phaseBaseIndex: number = timed.staging.statements.findIndex(
      ({ statement }) => statement.type === "base" && statement.phasePose !== undefined,
    );
    assert.ok(phaseBaseIndex >= 0);
    const armCoordFirst: number = walkerRig.links[upperArmLink]!.first;
    assert.ok(
      timed.reads.statements[phaseBaseIndex]!.unknowns.some(
        (u) => u.body === 1 && u.coordinates.includes(armCoordFirst),
      ),
      "phasePose with aims must record aimed link coordinates as written unknowns",
    );

    let physicsCalls: number = 0;
    const played = playSteps(
      {
        ...timed,
        passes: {
          ...timed.passes,
          moveMass: (...args) => {
            ++physicsCalls;
            return timed.passes.moveMass(...args);
          },
          fly: (...args) => {
            ++physicsCalls;
            return timed.passes.fly(...args);
          },
          simulateLoose: (...args) => {
            ++physicsCalls;
            return timed.passes.simulateLoose(...args);
          },
        },
      },
      { durations: [], limits: new Map(), wanted: [], counts: new Map() },
      null,
    );
    assert.equal(played.type, "played");
    assert.equal(physicsCalls, 0, "stair phasePose must perform zero physics/dynamics work");

    const written = acceptStaged(
      AutoMovieKinematicsMovementWriting.write(played.timed, played.movement, {
        name: "stair-climb-phase-pose",
        loose: [],
        end: duration,
      }),
    );
    const reader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: written }));

    const leftFootIdx: number = walkerRig.links.findIndex(({ id }) => id === "left-foot");
    const rightFootIdx: number = walkerRig.links.findIndex(({ id }) => id === "right-foot");
    const leftShankIdx: number = walkerRig.links.findIndex(({ id }) => id === "left-shank");
    const rightShankIdx: number = walkerRig.links.findIndex(({ id }) => id === "right-shank");
    const leftSoleSite = TWO_LEGGED_RIG.sites!.find(({ id }) => id === "left-sole")!;
    const rightSoleSite = TWO_LEGGED_RIG.sites!.find(({ id }) => id === "right-sole")!;
    assert.ok(leftFootIdx >= 0 && rightFootIdx >= 0 && leftSoleSite.on.type === "link" && rightSoleSite.on.type === "link");

    const readLinkTf = (frames: Float64Array, idx: number): IAutoMovieRigidTransform => {
      const o: number = 7 * idx;
      return {
        position: { x: frames[o]!, y: frames[o + 1]!, z: frames[o + 2]! },
        rotation: { x: frames[o + 3]!, y: frames[o + 4]!, z: frames[o + 5]!, w: frames[o + 6]! },
      };
    };

    const soleWorldAt = (t: number, footIdx: number, soleFrame: IAutoMovieRigidTransform): IAutoMovieRigidTransform => {
      const side = t >= duration ? "left" : "right";
      const bodySample = reader.read({ second: t, side }).bodies[1]!;
      assert.equal(bodySample.type, "present");
      return AutoMovieGeometryRigidTransform.prepareCompose(readLinkTf(bodySample.frames, footIdx))(soleFrame);
    };

    // Exact foothold height arrival at each beat landing (beat 0 at 0.8s -> +0.16 m; beat 1 at 1.6s -> +0.32 m; beat 2 at 2.4s -> +0.48 m).
    const leftStartY: number = soleWorldAt(0, leftFootIdx, leftSoleSite.on.frame).position.y;
    const rightStartY: number = soleWorldAt(0, rightFootIdx, rightSoleSite.on.frame).position.y;
    const leftStep1Y: number = soleWorldAt(0.8, leftFootIdx, leftSoleSite.on.frame).position.y;
    const rightStep2Y: number = soleWorldAt(1.6, rightFootIdx, rightSoleSite.on.frame).position.y;
    const leftStep3Y: number = soleWorldAt(2.4, leftFootIdx, leftSoleSite.on.frame).position.y;
    assert.ok(Math.abs((leftStep1Y - leftStartY) - stepRise) <= 0.005, `step 1 rise mismatch: ${leftStep1Y - leftStartY}`);
    assert.ok(Math.abs((rightStep2Y - rightStartY) - 2 * stepRise) <= 0.005, `step 2 rise mismatch: ${rightStep2Y - rightStartY}`);
    assert.ok(Math.abs((leftStep3Y - leftStartY) - 3 * stepRise) <= 0.005, `step 3 rise mismatch: ${leftStep3Y - leftStartY}`);

    // Verify pelvis roll is active (nonzero on uneven footholds) and strictly bounded within pelvisRollLimitDeg,
    // and sample dense 60 Hz trajectory to verify zero knee pops and zero foot slide!
    const sampleCount: number = 145; // 60 Hz across 2.4 s
    const leftKneePositions: { readonly x: number; readonly y: number; readonly z: number }[] = [];
    const rightKneePositions: { readonly x: number; readonly y: number; readonly z: number }[] = [];
    const rightSoleFrames: IAutoMovieRigidTransform[] = [];
    let maxPelvisRollDeg: number = 0;
    for (let i: number = 0; i < sampleCount; ++i) {
      const t: number = (duration * i) / (sampleCount - 1);
      const side = i === sampleCount - 1 ? "left" : "right";
      const bodySample = reader.read({ second: t, side }).bodies[1]!;
      assert.equal(bodySample.type, "present");

      // Check all joint limits at every 60 Hz sample.
      for (let c: number = 0; c < walkerRig.coordinates.length; ++c) {
        const meta = walkerRig.coordinates[c]!;
        assert.ok(
          bodySample.values[c]! >= meta.least - 1e-6 && bodySample.values[c]! <= meta.most + 1e-6,
          `coordinate ${meta.of} exceeded limit at t=${t}: ${bodySample.values[c]}`,
        );
      }

      const rootTf = readLinkTf(bodySample.frames, 0);
      // Local +X axis Y component equals sin(roll) for pure roll (yaw=pitch=0).
      const localXWorld = AutoMovieGeometryQuaternion.rotateVector(rootTf.rotation, { x: 1, y: 0, z: 0 });
      const rollDeg: number = Math.abs(Math.asin(Math.max(-1, Math.min(1, localXWorld.y))) * (180 / Math.PI));
      if (rollDeg > maxPelvisRollDeg) maxPelvisRollDeg = rollDeg;

      leftKneePositions.push(readLinkTf(bodySample.frames, leftShankIdx).position);
      rightKneePositions.push(readLinkTf(bodySample.frames, rightShankIdx).position);
      rightSoleFrames.push(
        AutoMovieGeometryRigidTransform.prepareCompose(readLinkTf(bodySample.frames, rightFootIdx))(rightSoleSite.on.frame),
      );
    }
    assert.ok(maxPelvisRollDeg > 1.0, `expected active pelvis roll on uneven stairs, got ${maxPelvisRollDeg} deg`);
    assert.ok(
      maxPelvisRollDeg <= rollLimitDeg + 0.05,
      `pelvis roll ${maxPelvisRollDeg} deg exceeded pelvisRollLimitDeg ${rollLimitDeg} deg`,
    );

    // Zero knee pops across the entire 60 Hz stair climb!
    const leftPops = auditMotionQuality.detectJointPops(leftKneePositions);
    const rightPops = auditMotionQuality.detectJointPops(rightKneePositions);
    assert.deepEqual(leftPops.pops, [], `left knee popped during stair climb: ${JSON.stringify(leftPops.pops)}`);
    assert.deepEqual(rightPops.pops, [], `right knee popped during stair climb: ${JSON.stringify(rightPops.pops)}`);

    // Zero foot slide on planted right sole during beat 0 (t in [0, 0.8] -> frames 0..48).
    const soleCorners = [
      { x: -0.04, y: 0, z: -0.15 },
      { x: 0.04, y: 0, z: -0.15 },
      { x: 0.04, y: 0, z: 0.1 },
      { x: -0.04, y: 0, z: 0.1 },
    ];
    const slideAudit = auditMotionQuality.measureFootSlide(rightSoleFrames, [{ startFrame: 0, endFrame: 48 }], {
      corners: soleCorners,
      maxSlide: 0.005,
    });
    assert.deepEqual(slideAudit.violations, [], `right sole slid on stair plant: maxSlide=${slideAudit.maxSlide}`);

    // Verify Aim IK alignment on upper-arm at beat 1 landing (t = 1.6 s) while pelvis is elevated and rolled.
    const armSample = reader.read({ second: 1.6, side: "right" }).bodies[1]!;
    assert.equal(armSample.type, "present");
    const armTf = readLinkTf(armSample.frames, upperArmLink);
    const aimSiteWorld = AutoMovieGeometryVector3.add(
      armTf.position,
      AutoMovieGeometryQuaternion.rotateVector(armTf.rotation, { x: 0.02, y: -0.1, z: 0.01 }),
    );
    const aimFwdWorld = AutoMovieGeometryQuaternion.rotateVector(armTf.rotation, { x: 0, y: -1, z: 0 });
    const toTarget = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.subtract(aimTargetWorld, aimSiteWorld),
    );
    const aimDot: number = AutoMovieGeometryVector3.dot(aimFwdWorld, toTarget);
    assert.ok(aimDot > 0.999, `upper-arm offset aim ray missed target during stair climb: dot=${aimDot}`);

    // Verify smooth release velocity settling to 0 at t = duration (blendOut = 0.25 s).
    const nearEnd = reader.read({ second: duration - 0.002, side: "right" }).bodies[1]!;
    const atEnd = reader.read({ second: duration, side: "left" }).bodies[1]!;
    assert.ok(nearEnd.type === "present" && atEnd.type === "present");
    const endRootSpeed: number =
      AutoMovieGeometryVector3.distance(
        readLinkTf(atEnd.frames, 0).position,
        readLinkTf(nearEnd.frames, 0).position,
      ) / 0.002;
    assert.ok(endRootSpeed < 0.05, `blendOut failed to settle exit root speed near zero: ${endRootSpeed} m/s`);

    // Arbitrary-seek parity (forward, reverse, shuffled, repeated vs fresh reader).
    const freshReader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: written }));
    for (const q of [2.35, 0.8, 0.0, 2.4, 1.6, 0.4, 1.2, 2.15, 0.8]) {
      const side = q === duration ? "left" : "right";
      assert.deepEqual(freshReader.read({ second: q, side }), reader.read({ second: q, side }));
    }
  });

  test("applies quintic blendIn/blendOut inertialization without overshoot and reports missing aim links", (): void => {
    const baseStaging: IAutoMovieStaging = {
      type: "staging",
      id: "inertialize-phase-pose",
      tolerance: { distance: 0.005, angle: 1, time: 0.01 },
      gravity: { x: 0, y: 0, z: 0 },
      clearance: null,
      end: { type: "instant", id: "end" },
      bodies: [
        {
          id: "walker",
          rig: TWO_LEGGED_RIG,
          fixed: false,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 1.42, z: 0 }, rotation: IDENTITY_ROT } },
        },
      ],
      statements: [
        { type: "instant", id: "begin", at: { type: "second", second: 0 } },
        { type: "instant", id: "mid", at: { type: "second", second: 0.5 } },
        { type: "instant", id: "end", at: { type: "second", second: 1.0 } },
      ],
    };
    const timed = timeStaging(baseStaging);
    const rig = timed.staging.bodies[0]!.rig;
    const kneeCoordIdx: number = rig.coordinates.findIndex(({ of }) => of === "left-shank");
    assert.ok(kneeCoordIdx >= 0);

    // Incoming pose starts with left knee bent at 48 deg while phasePose settles smoothly toward 0 deg at mid and 20 deg at end.
    const incomingValues = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    incomingValues[kneeCoordIdx] = 48;

    const findings: StagedFinding[] = [];
    const fitted = fitPhasePose({
      staging: timed.staging,
      body: 0,
      order: 0,
      name: "blend-phase",
      interval: { start: 0, end: 1.0 },
      ramp: 0,
      keySeconds: [0.5, 1.0],
      axes: null,
      supportFrame: null,
      incomingValues,
      findings,
      phasePose: {
        writesRoot: true,
        blendIn: 0.3,
        blendOut: 0.3,
        chains: [],
        keys: [
          {
            name: "mid",
            at: { type: "instant", id: "mid" },
            beatDuration: 0.5,
            stationStart: 0,
            advanceUnit: 0,
            root: { progress: 0, offset: { x: 0, y: 0, z: 0.25 } },
            channels: [{ of: "left-shank", axis: "bend", value: 0 }],
            aims: [{ link: "missing-head", target: { x: 0, y: 1.5, z: 2 } }],
          },
          {
            name: "end",
            at: { type: "instant", id: "end" },
            beatDuration: 0.5,
            stationStart: 0,
            advanceUnit: 0,
            root: { progress: 0, offset: { x: 0, y: 0, z: 0.5 } },
            channels: [{ of: "left-shank", axis: "bend", value: 20 }],
          },
        ],
      },
    });

    // Missing aim link produces a structured "reference" finding without aborting compilation.
    assert.equal(findings.length, 1);
    assert.equal(findings[0]!.kind, "reference");

    const kneeTrack = fitted.coordinates.get(kneeCoordIdx);
    assert.ok(kneeTrack !== undefined);
    // Entry preserves exact incoming 48 deg with zero jump, then decays monotonically without crossing below 0.
    assert.ok(Math.abs(kneeTrack.keys[0]!.value[0]! - 48) < 1e-9);
    for (const k of kneeTrack.keys) {
      if (k.second <= 0.3 + 1e-9) {
        assert.ok(k.value[0]! >= -1e-9 && k.value[0]! <= 48 + 1e-9, `blendIn overshot at t=${k.second}: ${k.value[0]}`);
      }
      if (k.second >= 0.7 - 1e-9) {
        assert.ok(k.value[0]! <= 20 + 1e-9, `blendOut overshot target 20 deg at t=${k.second}: ${k.value[0]}`);
      }
    }
    // Exit arrives at exact 20 deg with exact zero rate, and root arrives at z = 0.5 with zero exit velocity.
    const lastKnee = kneeTrack.keys.at(-1)!;
    assert.ok(Math.abs(lastKnee.value[0]! - 20) < 1e-9);
    assert.deepEqual(lastKnee.rate, [0]);
    assert.ok(fitted.place !== null);
    const lastRoot = fitted.place.keys.at(-1)!;
    assert.ok(Math.abs(lastRoot.value[2]! - 0.5) < 1e-9);
    assert.deepEqual(lastRoot.rate, [0, 0, 0]);
  });

  test("pure phasePose ending before staging.end skips redundant playMovement and matches full control bit-for-bit across playback and seeks", (): void => {
    const duration: number = 3.5;
    const staging: IAutoMovieStaging = {
      type: "staging",
      id: "multi-section-pure-phase-pose",
      tolerance: { distance: 0.005, angle: 1, time: 0.01 },
      gravity: { x: 0, y: 0, z: 0 },
      clearance: null,
      end: { type: "instant", id: "stop" },
      bodies: [
        {
          id: "walker",
          rig: TWO_LEGGED_RIG,
          fixed: false,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 1.42, z: 0 }, rotation: IDENTITY_ROT } },
        },
      ],
      statements: [
        { type: "instant", id: "stop", at: { type: "second", second: duration } },
        {
          type: "group",
          id: "stride",
          phasePose: makeWalkPhasePose(),
          statements: [
            { type: "instant", id: "begin", at: { type: "second", second: 0 } },
            { type: "group", id: "walk", statements: [] },
          ],
        },
      ],
    };

    const timed = timeStaging(staging);
    const runWithCanPlayBase = (allow: boolean) => {
      let checkBaseCalls: number = 0;
      const played = playSteps(
        {
          ...timed,
          passes: {
            ...timed.passes,
            canPlayBase: () => allow,
            checkBase: (...args) => {
              ++checkBaseCalls;
              return timed.passes.checkBase(...args);
            },
          },
        },
        { durations: [], limits: new Map(), wanted: [], counts: new Map() },
        null,
      );
      assert.equal(played.type, "played");
      const written = acceptStaged(
        AutoMovieKinematicsMovementWriting.write(played.timed, played.movement, {
          name: "multi-section-pure-phase-pose",
          loose: [],
          end: duration,
        }),
      );
      const reader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: written }));
      return { played, reader, checkBaseCalls };
    };

    const fast = runWithCanPlayBase(true);
    const control = runWithCanPlayBase(false);

    // Pure phasePose must skip the redundant initial playMovement (no `made` composition) and base checks.
    assert.equal(fast.played.movement.made, undefined);
    assert.equal(fast.checkBaseCalls, 0);
    // Control path runs both initial playMovement (populating `made`) and checkBase.
    assert.ok(control.played.movement.made !== undefined);
    assert.ok(control.checkBaseCalls > 0);

    // Exact bit-identical frames and joint coordinates across playback and arbitrary seeks (both during and after the walk).
    const sampleTimes: readonly number[] = [0, 0.25, 0.5, 1.0, 1.5, 2.0, 2.75, 3.5, 1.25, 0.0, 3.0];
    for (const t of sampleTimes) {
      const side = t >= duration ? "left" : "right";
      const sFast = fast.reader.read({ second: t, side }).bodies[0]!;
      const sCtrl = control.reader.read({ second: t, side }).bodies[0]!;
      assert.ok(sFast.type === "present" && sCtrl.type === "present");
      assert.equal(sFast.frames.length, sCtrl.frames.length);
      for (let i: number = 0; i < sFast.frames.length; ++i) {
        assert.ok(
          Object.is(sFast.frames[i], sCtrl.frames[i]),
          `frame[${i}] mismatch at t=${t}: fast=${sFast.frames[i]} vs ctrl=${sCtrl.frames[i]}`,
        );
      }
      assert.equal(sFast.values.length, sCtrl.values.length);
      for (let i: number = 0; i < sFast.values.length; ++i) {
        assert.ok(
          Object.is(sFast.values[i], sCtrl.values[i]),
          `value[${i}] mismatch at t=${t}: fast=${sFast.values[i]} vs ctrl=${sCtrl.values[i]}`,
        );
      }
    }
  });
});
