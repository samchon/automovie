import type { IAutoMovieRig, IAutoMovieStagedMotion, IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { createRidingBarrier } from "../test/createRidingBarrier";
import { read } from "../test/read";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import type { IPlayedStaging } from "./IPlayedStaging";
import { compileStagingMotion } from "./compileStagingMotion";
import { registerPasses } from "./registerPasses";
import { reportPlayed } from "./reportPlayed";

test("the motion before the corrections is needed for implicit growth even without a list of corrections", (): void => {
  const db = createDatabase();
  try {
    const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
    read(db, (context) => {
      const passes = register(context);
      const played = compileStagingMotion({ passes, staging: createRidingBarrier(), continues: null, rig: () => assert.fail("Every rig is stated in place.") });
      assert.ok(played.success);
      const { motion } = played.value;
      const reported = (asked: IPlayedStaging) => {
        let laid: IAutoMovieStagedMotion | null | undefined;
        const { report } = reportPlayed({
          ...passes,
          writeMotion: () => assert.fail("A draft is no record."),
          reportStaging: (unit, props) => {
            laid = props.laid;
            return passes.reportStaging(unit, props);
          },
        }, asked);
        // The way of the sledge is met, though what it bears was corrected.
        const way = report.statements.find(({ statement }) => statement.path[0] === "slides");
        assert.ok(way !== undefined && way.answers.length > 0 && way.answers.every(({ outcome }) => outcome.type === "met"));
        const base = report.statements.find(({ statement }) => statement.path[0] === "barrier-rests");
        assert.ok(base);
        return { laid, growth: base.assumed.filter((one) => one.type === "growth"), corrections: report.corrections };
      };
      const implicit = reported(played.value);
      const { laid, growth, corrections } = reported(askCorrections(played.value));
      assert.equal(implicit.corrections, null);
      assert.ok(corrections?.some(({ body }) => body === "barrier"));
      assert.deepEqual(implicit.growth, [{ type: "growth" }]);
      assert.deepEqual(implicit.growth, growth);
      assert.ok(implicit.laid);
      assert.ok(Math.abs(liftOf(implicit.laid)) <= 0.1);
      assert.ok(laid);
      assert.ok(Math.abs(liftOf(laid)) <= 0.1, `${liftOf(laid)} deg before the corrections`);
      assert.ok(Math.abs(liftOf(motion) - 30) <= 0.1, `${liftOf(motion)} deg after them`);

      // With the growth time stated there is no implicit comparison to make.
      const source = createRidingBarrier();
      const stated = compileStagingMotion({
        passes, continues: null, rig: () => assert.fail("Every rig is stated in place."),
        staging: {
          ...source, id: "stated-growth",
          statements: source.statements.map((one) => one.type === "base"
            ? { ...one, correction: { fade: { before: 1, after: 1 } } }
            : one),
        },
      });
      assert.ok(stated.success);
      const explicit = reported(stated.value);
      assert.equal(explicit.laid, null);
      assert.equal(explicit.corrections, null);
      assert.deepEqual(explicit.growth, []);
      assert.ok(Math.abs(liftOf(stated.value.motion) - 30) <= 0.1);
      const listed = reported(askCorrections(stated.value));
      assert.ok(listed.laid);
      assert.ok(Math.abs(liftOf(listed.laid)) <= 0.1);
      assert.deepEqual(listed.growth, []);
    });
  } finally {
    db.close();
  }
});

function askCorrections(played: IPlayedStaging): IPlayedStaging {
  const { reportBasis } = played;
  assert.ok(reportBasis.type === "played");
  const { timed } = reportBasis;
  const staging = { ...timed.staging, staging: { ...timed.staging.staging, report: ["corrections" as const] } };
  return { ...played, reportBasis: { ...reportBasis, timed: { ...timed, staging } } };
}

/** The angle of the barrier at 1 s, in degrees. */
function liftOf(motion: IAutoMovieStagedMotion): number {
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success);
  const barrier = player.value.read({ second: 1 }).bodies[1];
  assert.ok(barrier?.type === "present");
  return barrier.values[0]!;
}

test("only the requested simulation survives in the report when a cord changes how it follows", (): void => {
  const rig: IAutoMovieRig = {
    ...createBlockRig({ id: "block", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 2, sites: [] }),
    loose: [{
      type: "cord", id: "line", material: "surface", closed: false, radius: 0.01,
      density: 0.2, stretch: null, bend: 0, twist: 0, damping: 0.5,
      rest: Float64Array.of(0, -0.1, 0, 0, -0.6, 0, 0, -1.1, 0),
      fixed: [{ link: "blockBody", points: Uint32Array.of(0) }],
    }],
  };
  const post = placeBody("post", rig, {}, true);
  const db = createDatabase();
  try {
    const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
    read(db, (context) => {
      const passes = register(context);
      let before: IPlayedStaging | null = null;
      for (const strong of [false, true, false]) {
        const staging: IAutoMovieStaging = {
          ...TRIAL_SETTING, id: "cord", end: atMoment("end"),
          bodies: [strong ? { ...post, simulates: ["line"] } : post],
          statements: [momentAt("begin", 0), momentAt("end", 1)],
        };
        const calls: string[] = [];
        const played: ReturnType<typeof compileStagingMotion> = compileStagingMotion({
          staging, before, continues: null, rig: () => assert.fail("The rig is inline."),
          passes: {
            ...passes,
            simulateLoose: (unit, props) => {
              calls.push("simulation");
              return passes.simulateLoose(unit, props);
            },
            followLoose: (unit, props) => {
              calls.push("lag");
              return passes.followLoose(unit, props);
            },
          },
        });
        assert.ok(played.success, played.success ? "" : JSON.stringify(played.errors));
        before = played.value;
        const { report } = reportPlayed(passes, before);
        assert.deepEqual(calls, [strong ? "simulation" : "lag"]);
        assert.deepEqual(report.simulated, strong
          ? [{ body: "post", part: "line", interval: { start: 0, end: 1 } }]
          : undefined);
      }
    });
  } finally {
    db.close();
  }
});
