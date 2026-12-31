import {
  atMoment,
  createBlockRig,
  momentAt,
  origin,
  placeBody,
  spanOf,
  trialSetting,
} from "@automovie/config/test-inputs";
import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import * as K from "@automovie/kinematics";
import * as P from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareTestScene } from "../test/staged/prepareTestScene";
import { prepareCameraSweep } from "./prepareCameraSweep";

test("only solids connected by scheduled lifetimes can affect the requested body", (): void => {
  for (const [start, end, omitted] of [
    [1.25, 2.75, ["late", "bridge"]],
    [0.75, 2.75, ["late"]],
    [0.75, 3.25, []],
    [1, 3, []],
  ] as const) {
    const staging: IAutoMovieStaging = {
      ...trialSetting(),
      id: "encounters",
      clearance: { margin: 0.01 },
      end: atMoment("finish"),
      bodies: [
        block("late", 2, "entry", "finish"),
        block("early", 0, "begin", "exit"),
        block("bridge", 1, "on", "off"),
      ],
      statements: [
        momentAt("begin", 0), momentAt("exit", 1),
        momentAt("entry", 3), momentAt("finish", 4),
        momentAt("on", start), momentAt("off", end),
      ],
    };
    const selected = play(staging, true);
    const full = play(staging, false);
    assert.deepEqual(full.unread ?? [], []);
    assert.deepEqual(selected.unread ?? [], omitted.map((id) => ({
      body: full.bodies.findIndex((body) => body.id === id),
      root: true,
      coordinates: new Int32Array(),
      interval: id === "late" ? { start: 3, end: 4 } : { start, end },
    })));

    const partial = prepareTestScene(selected);
    const scene = prepareTestScene(full, { radius: 0.1 });
    assert.ok(partial.success && scene.success);
    const links = scene.value.links();
    assert.ok(links.success);
    const early = full.bodies.findIndex(({ id }) => id === "early");
    for (const second of [0.875, 0.25, 1]) {
      const expected: IAutoMovieStagedSampleBody | undefined =
        scene.value.read(second, "left").bodies[early];
      assert.equal(expected?.type, "present");
      assert.deepEqual(partial.value.read(second, "left").bodies[early], expected);
    }

    // Probe every block separately so another hit cannot hide a stale obstacle.
    for (const [second, side, present] of [
      [3, "right", ["late", ...(end > 3 ? ["bridge"] : [])]],
      [1, "left", ["early", ...(start < 1 ? ["bridge"] : [])]],
      [1, "right", start <= 1 ? ["bridge"] : []],
      [1.125, "right", start <= 1 ? ["bridge"] : []],
      [2, "right", ["bridge"]],
      [2.875, "right", end >= 3 ? ["bridge"] : []],
      [3, "left", end >= 3 ? ["bridge"] : []],
    ] as const) {
      const sweep = prepareCameraSweep(links.value, scene.value.read(second, side));
      const active: readonly string[] = present;
      for (const [x, id] of ["early", "bridge", "late"].entries()) {
        const point = { x, y: 0, z: 0 };
        assert.deepEqual(
          sweep({ from: point, to: point, ball: "camera" }),
          active.includes(id)
            ? { type: "initial-overlap", obstacle: `${id}/${id}Body` }
            : { type: "clear" },
          `${id} at ${second} (${side}), bridge ${start} to ${end}`,
        );
      }
    }
  }
});

function block(id: string, x: number, from: string, to: string): IAutoMovieStagingBody {
  const rig = createBlockRig({
    id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [],
  });
  return {
    ...placeBody(id, rig, { place: { ...origin(), position: { x, y: 0, z: 0 } } }, true),
    exists: spanOf(atMoment(from), atMoment(to)),
  };
}

function play(staging: IAutoMovieStaging, selective: boolean): IAutoMovieStagedMotion {
  const played = K.AutoMovieKinematicsStagingPlaying.play({
    passes: passes(),
    staging,
    continues: null,
    rig: () => assert.fail("All rigs are inline."),
    ...(selective && { demand: { outputs: [{ body: "early" }] } }),
  });
  assert.ok(played.success, JSON.stringify(played.success ? [] : played.errors));
  assert.equal(played.value.reportBasis.type, "played");
  assert.deepEqual(played.value.findings, []);
  const checked = K.AutoMovieKinematicsMotionChecking.check({ motion: played.value.motion });
  assert.ok(checked.success, JSON.stringify(checked.success ? [] : checked.errors));
  return checked.value;
}

/** Run the public services directly without a compiler session. */
function passes(): K.AutoMovieKinematicsStepPlaying.IPasses {
  function direct<Props, Value, Fallback>(
    service: (props: Props) => IAutoMovieStagingResult<Value, Fallback>,
  ) {
    return (_unit: string, props: Props): IAutoMovieStagingResult<Value, Fallback> => service(props);
  }
  return {
    admitRig: direct(K.AutoMovieKinematicsRigAdmission.admit),
    readStaging: direct(K.AutoMovieKinematicsStagingReading.read),
    findReads: direct(K.AutoMovieKinematicsStatementReads.find),
    layWay: direct(K.AutoMovieKinematicsPathLaying.lay),
    timeWay: direct(K.AutoMovieKinematicsPathTiming.time),
    playWay: direct(K.AutoMovieKinematicsPathPlaying.play),
    solveTimes: direct(K.AutoMovieKinematicsMomentTimes.solve),
    layBase: direct(K.AutoMovieKinematicsBaseLaying.lay),
    placeContacts: direct(K.AutoMovieKinematicsContactPlacing.place),
    solvePose: direct(K.AutoMovieKinematicsPoseSolve.solve),
    layApproach: direct(K.AutoMovieKinematicsApproachLaying.lay),
    moveMass: direct(K.AutoMovieKinematicsMassMovement.move),
    fly: direct(P.AutoMoviePhysicsFlight.fly),
    simulateLoose: direct(P.AutoMoviePhysicsLooseSimulation.simulate),
    followLoose: direct(P.AutoMoviePhysicsLooseFollowing.follow),
    prepareClearance: direct(K.AutoMovieKinematicsClearanceMeasuring.prepare),
    measureClearances: direct(K.AutoMovieKinematicsClearanceMeasuring.measure),
    checkBase: direct(K.AutoMovieKinematicsBaseChecking.check),
    writeMotion: direct(K.AutoMovieKinematicsMotionWriting.write),
    reportStaging: direct(K.AutoMovieKinematicsStagingReporting.report),
    cutPhases: K.AutoMovieKinematicsPhaseCut.cut,
    readHolders: K.AutoMovieKinematicsHolderReading.read,
    orderStretches: K.AutoMovieKinematicsStretchOrder.order,
    orderSolve: K.AutoMovieKinematicsSolveOrder.order,
    readContacts: K.AutoMovieKinematicsContactReading.read,
    measureSupport: K.AutoMovieKinematicsMassSupport.measure,
    boundReach: K.AutoMovieKinematicsReach.bound,
    shapeStep: K.AutoMovieKinematicsEasedStep.shape,
    joinPoses: K.AutoMovieKinematicsPoseJoining.join,
    readClearances: K.AutoMovieKinematicsClearanceMeasuring.read,
    findWay: P.AutoMoviePhysicsWaySearch.find,
    foldMotion: K.AutoMovieKinematicsMotionFolding.fold,
    sweepTree: K.AutoMovieKinematicsTreeSweep.sweep,
    placeFrames: K.AutoMovieKinematicsFrameReading.place,
    prepareSurfaces: (stage) => stage,
    tell: (finding) => assert.fail(finding.reason),
  };
}
