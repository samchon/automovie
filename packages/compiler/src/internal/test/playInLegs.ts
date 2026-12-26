import type {
  IAutoMovieResolvedDecision,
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
import type { IPlayedLegs } from "../staging-compilation/IPlayedLegs";
import { playLeg } from "../staging-compilation/playLeg";
import { playLegs } from "../staging-compilation/playLegs";
import { registerPasses } from "../staging-compilation/registerPasses";
import { read } from "./read";

/** A staging that was played in legs, with where each of them began. */
interface IInLegs extends Omit<IPlayedLegs, "legs"> {
  /** The second of each leg and the ids of the bodies that began in it, from the first leg on. */
  readonly legs: readonly { readonly second: number; readonly bodies: readonly string[] }[];
}

/**
 * Play a staging without loose things through the loop over its legs, with the player that is shipped.
 */
export function playInLegs(staging: IAutoMovieStaging): IInLegs {
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  const legs: IInLegs["legs"][number][] = [];
  const answer: IPlayedLegs = read(db, (context) => {
    const passes = register(context);
    const declared = valueOf(AutoMovieKinematicsStagingOpening.read({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
    const rigs = Object.fromEntries(declared.staging.bodies.map(({ id, rig }) => [id, rig]));
    const readLeg = (decided: readonly IAutoMovieResolvedDecision[]): IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ILegRead> => {
      if (decided.length === 0) return { success: true, value: declared };
      const again = valueOf(passes.readStaging(`${staging.id}/${decided.length}`, { staging, rigs, decided }));
      return { success: true, value: { staging: again, reads: valueOf(passes.findReads(`${staging.id}/${decided.length}`, { staging: again })) } };
    };
    return valueOf(playLegs({
      passes,
      read: readLeg,
      edition: [],
      play: (asked) => {
        let bodies: readonly string[] = [];
        const open: AutoMovieKinematicsStepPlaying.ILegAsked["open"] = (timed) => {
          const opened: AutoMovieKinematicsStepPlaying.IOpenedLeg = asked.open(timed);
          bodies = [...opened.bodies].map((body) => timed.staging.bodies[body]!.id);
          return opened;
        };
        const played = playLeg({ ...asked, open });
        legs.push({ second: asked.leg.second, bodies });
        return played;
      },
      write: (timed, movement, loose) => AutoMovieKinematicsMovementWriting.write(timed, movement, { name: staging.id, loose }),
      draft: (timed, movement, loose, end) => AutoMovieKinematicsMovementWriting.write(timed, movement, { name: null, loose, ...(end === undefined ? {} : { end }) }),
    }));
  });
  db.close();
  return { ...answer, legs };
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
