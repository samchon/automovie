import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieCompilerRecording } from "../../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../../records/createDatabase";
import type { ITimed } from "../../staging-compilation/ITimed";
import { readDeclaration } from "../../staging-compilation/readDeclaration";
import { registerPasses } from "../../staging-compilation/registerPasses";
import { setTimes } from "../../staging-compilation/setTimes";
import { read } from "../read";

/** Read a staging of the trial and give its moments their seconds, for a test of one part behind that. */
export function timeStaging(staging: IAutoMovieStaging): ITimed {
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  const timed: ITimed = read(db, (context) => {
    const passes = register(context);
    const declared = readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } });
    assert.ok(declared.success, declared.success ? "" : JSON.stringify(declared.errors));
    const times = setTimes({ passes, ...declared.value, ways: [], state: { durations: [], limits: new Map(), wanted: [] } });
    assert.ok(times.success, times.success ? "" : JSON.stringify(times.errors));
    return times.value;
  });
  db.close();
  return timed;
}
