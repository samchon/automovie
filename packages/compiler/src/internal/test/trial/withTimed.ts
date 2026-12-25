import type {
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMovieKinematicsStagingOpening,
  type AutoMovieKinematicsStepPlaying,
  AutoMovieKinematicsTimeSetting,
  AutoMovieKinematicsWayLaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";

import { AutoMovieCompilerRecording } from "../../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../../records/createDatabase";
import { registerPasses } from "../../staging-compilation/registerPasses";
import { read } from "../read";

/**
 * Work on a staging of the trial at its seconds, with its ways laid.
 *
 * The services answer only while `work` runs, because their records belong to one request.
 */
export function withTimed<Value>(
  staging: IAutoMovieStaging,
  work: (timed: AutoMovieKinematicsStepPlaying.ITimed) => Value,
  continues?: IAutoMovieStagedState,
): Value {
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  const answer: Value = read(db, (context) => {
    const passes = register(context);
    const declared = valueOf(AutoMovieKinematicsStagingOpening.read({ passes, staging, ...(continues && { continues }), rig: () => { throw new Error("Every body states its rig in place."); } }));
    const ways = valueOf(AutoMovieKinematicsWayLaying.lay({ passes, ...declared }));
    return work(valueOf(AutoMovieKinematicsTimeSetting.set({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } })));
  });
  db.close();
  return answer;
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
