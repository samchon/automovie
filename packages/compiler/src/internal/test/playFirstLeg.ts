import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMovementWriting,
  AutoMovieKinematicsStagingOpening,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { openLeg } from "../staging-compilation/openLeg";
import { playLeg } from "../staging-compilation/playLeg";
import { registerPasses } from "../staging-compilation/registerPasses";
import { read } from "./read";

/** A staging that was played as if nothing undecided came. */
interface IFirstLeg {
  /** The staging as it was read, with its open events. */
  readonly staging: IAutoMovieResolvedStaging;

  /** The staging at its seconds. */
  readonly timed: AutoMovieKinematicsStepPlaying.ITimed;

  /** Its movement. */
  readonly motion: IAutoMovieStagedMotion;
}

/** Play the first leg of a staging to the end of the staging, for a test of what ends it. */
export function playFirstLeg(staging: IAutoMovieStaging): IFirstLeg {
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  const first: IFirstLeg = read(db, (context) => {
    const passes = register(context);
    const declared = valueOf(AutoMovieKinematicsStagingOpening.read({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
    const leg: AutoMovieKinematicsStepPlaying.ILeg = { second: -Infinity, by: null, decided: [], passed: new Map(), curved: new Map(), locks: [] };
    const { timed, played, loose } = valueOf(playLeg({
      passes,
      staging: declared.staging,
      reads: declared.reads,
      leg,
      state: { durations: [], limits: new Map(), wanted: [], counts: new Map() },
      open: (times) => openLeg({ before: null, timed: times, requests: times.requests, leg }).opened,
      ends: () => Infinity,
    }));
    const motion = valueOf(AutoMovieKinematicsMovementWriting.write(timed, played.movement, {
      name: staging.id,
      loose: loose.flatMap((course) => course.runs),
    }));
    return { staging: declared.staging, timed, motion };
  });
  db.close();
  return first;
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
