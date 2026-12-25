import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPasses } from "../../leg-solving/IPasses";
import type { ITimed } from "../../leg-solving/ITimed";
import { setTimes } from "../../schedule-setting/setTimes";
import { readDeclaration } from "../../staging-opening/readDeclaration";
import { bindPasses } from "../bindPasses";

/** Read a staging of the trial and give its moments their seconds, for a test of one part behind that. */
export function timeStaging(staging: IAutoMovieStaging): ITimed {
  const passes: IPasses = bindPasses();
  const declared = readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } });
  assert.ok(declared.success, declared.success ? "" : JSON.stringify(declared.errors));
  const times = setTimes({ passes, ...declared.value, ways: [], state: { durations: [], limits: new Map(), wanted: [] } });
  assert.ok(times.success, times.success ? "" : JSON.stringify(times.errors));
  return times.value;
}
