import type {
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPasses } from "../../leg-solving/IPasses";
import type { ITimed } from "../../leg-solving/ITimed";
import { setTimes } from "../../schedule-setting/setTimes";
import { readDeclaration } from "../../staging-opening/readDeclaration";
import { layWays } from "../../way-playing/layWays";
import { bindPasses } from "../bindPasses";

/**
 * Work on a staging of the trial at its seconds, with its ways laid.
 *
 * @param continues The state of an earlier staging that this one goes on from.
 */
export function withTimed<Value>(
  staging: IAutoMovieStaging,
  work: (timed: ITimed) => Value,
  continues?: IAutoMovieStagedState,
): Value {
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, ...(continues && { continues }), rig: () => { throw new Error("Every body states its rig in place."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  return work(valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } })));
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
