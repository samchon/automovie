import type { IAutoMovieResolvedStaging, IAutoMovieStagedMotion, IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import type { ITimed } from "../staging-compilation/ITimed";
import { layWays } from "../staging-compilation/layWays";
import { playStaging } from "../staging-compilation/playStaging";
import { readDeclaration } from "../staging-compilation/readDeclaration";
import { registerPasses } from "../staging-compilation/registerPasses";
import { setTimes } from "../staging-compilation/setTimes";
import { read } from "./read";

/** A staging that was played as if nothing undecided came. */
interface IPlayedLeg {
  /** The staging as it was read, with its open events. */
  readonly staging: IAutoMovieResolvedStaging;

  /** The staging at its seconds. */
  readonly timed: ITimed;

  /** Its movement. */
  readonly motion: IAutoMovieStagedMotion;
}

/** Play the first leg of a staging, for a test of what ends it. */
export function playLeg(staging: IAutoMovieStaging): IPlayedLeg {
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  const leg: IPlayedLeg = read(db, (context) => {
    const passes = register(context);
    const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
    const ways = valueOf(layWays({ passes, ...declared }));
    const timed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
    return { staging: declared.staging, timed, motion: valueOf(playStaging(passes, declared.staging, declared.reads)).compilation.motion };
  });
  db.close();
  return leg;
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
