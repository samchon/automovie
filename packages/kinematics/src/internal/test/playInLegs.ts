import type {
  IAutoMovieResolvedDecision,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { AutoMovieKinematicsMovementWriting } from "../../services/AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsStagingOpening } from "../../services/AutoMovieKinematicsStagingOpening";
import type { IPlayedLegs } from "../staging-playing/IPlayedLegs";
import { playLeg } from "../staging-playing/playLeg";
import { playLegs } from "../staging-playing/playLegs";
import { bindPasses } from "./bindPasses";

/** A staging that was played in legs, with where each of them began. */
interface IInLegs extends Omit<IPlayedLegs, "legs"> {
  /** The second of each leg and the ids of the bodies that began in it, from the first leg on. */
  readonly legs: readonly { readonly second: number; readonly bodies: readonly string[] }[];
}

/**
 * Play a staging without loose things through the loop over its legs, with the player that is shipped.
 */
export function playInLegs(staging: IAutoMovieStaging): IInLegs {
  const passes: AutoMovieKinematicsStepPlaying.IPasses = bindPasses();
  const legs: IInLegs["legs"][number][] = [];
  const declared = valueOf(AutoMovieKinematicsStagingOpening.read({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const rigs = Object.fromEntries(declared.staging.bodies.map(({ id, rig }) => [id, rig]));
  const readLeg = (decided: readonly IAutoMovieResolvedDecision[]): IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ILegRead> => {
    if (decided.length === 0) return { success: true, value: declared };
    const again = valueOf(passes.readStaging(`${staging.id}/${decided.length}`, { staging, rigs, decided }));
    return { success: true, value: { staging: again, reads: valueOf(passes.findReads(`${staging.id}/${decided.length}`, { staging: again })) } };
  };
  const answer: IPlayedLegs = valueOf(playLegs({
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
  return { ...answer, legs };
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
