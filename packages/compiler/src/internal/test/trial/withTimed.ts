import type { IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieCompilerRecording } from "../../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../../records/createDatabase";
import type { ITimed } from "../../staging-compilation/ITimed";
import { layWays } from "../../staging-compilation/layWays";
import { readDeclaration } from "../../staging-compilation/readDeclaration";
import { registerPasses } from "../../staging-compilation/registerPasses";
import { setTimes } from "../../staging-compilation/setTimes";
import { read } from "../read";

/**
 * Work on a staging of the trial at its seconds, with its ways laid.
 *
 * The services answer only while `work` runs, because their records belong to one request.
 */
export function withTimed<Value>(staging: IAutoMovieStaging, work: (timed: ITimed) => Value): Value {
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  const answer: Value = read(db, (context) => {
    const passes = register(context);
    const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
    const ways = valueOf(layWays({ passes, ...declared }));
    return work(valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } })));
  });
  db.close();
  return answer;
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
