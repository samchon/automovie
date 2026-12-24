import type { IAutoMovieResolvedDecision, IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import type { ILegAsked } from "../staging-compilation/ILegAsked";
import type { ILegPlayed } from "../staging-compilation/ILegPlayed";
import type { ILegRead } from "../staging-compilation/ILegRead";
import type { IOpenedLeg } from "../staging-compilation/IOpenedLeg";
import type { IPassState } from "../staging-compilation/IPassState";
import type { IPasses } from "../staging-compilation/IPasses";
import type { IPlayedLegs } from "../staging-compilation/IPlayedLegs";
import type { ITimed } from "../staging-compilation/ITimed";
import { layWays } from "../staging-compilation/layWays";
import { playLegs } from "../staging-compilation/playLegs";
import { playSteps } from "../staging-compilation/playSteps";
import { readDeclaration } from "../staging-compilation/readDeclaration";
import { registerPasses } from "../staging-compilation/registerPasses";
import { setTimes } from "../staging-compilation/setTimes";
import { writeMovement } from "../staging-compilation/writeMovement";
import { read } from "./read";

/** A staging that was played in legs, with where each of them began. */
interface IInLegs extends IPlayedLegs {
  /** The second of each leg and the ids of the bodies that began in it, from the first leg on. */
  readonly legs: readonly { readonly second: number; readonly bodies: readonly string[] }[];
}

/**
 * Play a staging without loose things through the loop over its legs, for a test of the loop.
 *
 * The player works every leg out from the begin of the staging and not from the state at its second.
 * The loop takes from it only what lies behind that second, for the bodies that begin there. So a body
 * can jump at the seam, and a test of what is steady there needs the player that is shipped.
 */
export function playInLegs(staging: IAutoMovieStaging): IInLegs {
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  const legs: IInLegs["legs"][number][] = [];
  const answer: IPlayedLegs = read(db, (context) => {
    const passes = register(context);
    const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
    const rigs = Object.fromEntries(declared.staging.bodies.map(({ id, rig }) => [id, rig]));
    const readLeg = (decided: readonly IAutoMovieResolvedDecision[]): IAutoMovieStagingResult<ILegRead> => {
      if (decided.length === 0) return { success: true, value: declared };
      const again = valueOf(passes.readStaging(`${staging.id}/${decided.length}`, { staging, rigs, decided }));
      return { success: true, value: { staging: again, reads: valueOf(passes.findReads(`${staging.id}/${decided.length}`, { staging: again })) } };
    };
    return valueOf(playLegs({
      passes,
      read: readLeg,
      play: (asked) => {
        const { opened, played } = playOne(asked);
        legs.push({ second: asked.leg.second, bodies: [...opened.bodies].map((body) => played.timed.staging.bodies[body]!.id) });
        return { success: true, value: played };
      },
      write: (timed, movement, loose, end) => writeMovement(timed, movement, { part: "", loose, ...(end === undefined ? {} : { end }) }),
    }));
  });
  db.close();
  return { ...answer, legs };
}

/** Play one leg to the end of the staging. */
function playOne({ passes: services, staging, reads, leg, state: begun, open }: ILegAsked): { readonly opened: IOpenedLeg; readonly played: ILegPlayed } {
  let told: IPasses.IFinding[] = [];
  const passes: IPasses = { ...services, tell: (finding) => told.push(finding) };
  const ways = valueOf(layWays({ passes, staging, reads }));
  const solve = (state: IPassState): IAutoMovieStagingResult<ITimed> => setTimes({ passes, staging, reads, ways, state, leg });
  const laid: readonly IPasses.IFinding[] = told;
  let state: IPassState = begun;
  let timed: ITimed = valueOf(solve(state));
  for (;;) {
    told = [];
    const one = valueOf(playSteps(timed, state, solve));
    if (one.type !== "played") {
      ({ timed, state } = one);
      continue;
    }
    const opened: IOpenedLeg | null = open({ world: null, timed: { ...one.timed, tracks: one.tracks }, requests: [] });
    assert.ok(opened !== null, "The declared movement was not opened.");
    return {
      opened,
      played: {
        timed: one.timed,
        state,
        played: one,
        loose: [],
        done: new Set(one.timed.steps.keys()),
        worlds: new Map(),
        told: [...laid, ...told, ...one.timed.told].map((finding) => ({ finding, second: null })),
      },
    };
  }
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
