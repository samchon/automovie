import type { IAutoMovieStagedMotion } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { createRidingBarrier } from "../test/createRidingBarrier";
import { read } from "../test/read";
import type { IPlayedStaging } from "./IPlayedStaging";
import { compileStagingMotion } from "./compileStagingMotion";
import { registerPasses } from "./registerPasses";
import { reportPlayed } from "./reportPlayed";

test("the motion before the corrections is made for a report that asks for them, and for no other", (): void => {
  const db = createDatabase();
  try {
    const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
    read(db, (context) => {
      const passes = register(context);
      const played = compileStagingMotion({ passes, staging: createRidingBarrier(), continues: null, rig: () => assert.fail("Every rig is stated in place.") });
      assert.ok(played.success);
      const { motion } = played.value;
      const reported = (asked: IPlayedStaging): IAutoMovieStagedMotion | null | undefined => {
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
        return laid;
      };
      assert.equal(reported(played.value), null);
      const laid = reported(askCorrections(played.value));
      assert.ok(laid);
      assert.ok(Math.abs(liftOf(laid)) <= 0.1, `${liftOf(laid)} deg before the corrections`);
      assert.ok(Math.abs(liftOf(motion) - 30) <= 0.1, `${liftOf(motion)} deg after them`);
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
