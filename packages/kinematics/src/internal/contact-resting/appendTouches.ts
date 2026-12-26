import type {
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { addressKey } from "../staging-reading/addressKey";
import { momentKeys } from "../staging-opening/momentKeys";
import type { IFoundTouch } from "./IFoundTouch";
import type { ITouch } from "./ITouch";
import { touchName } from "./touchName";

/**
 * Write touches that were found behind the statements of a staging.
 *
 * Two that stick stay together where they first touch. So a relation joins them from then on, as if
 * the author had stated it. It stands behind all declared statements and its moments behind all
 * declared ones, so these keep their numbers. Its address is that of the statement which lets both
 * stick with one more step, so whatever is wrong with it is told there.
 *
 * A touch of solid bodies is a push at one second. It needs neither a statement nor a moment.
 *
 * @param staging The staging without touches.
 * @returns The same staging when nothing stays together.
 */
export function appendTouches(
  staging: IAutoMovieResolvedStaging,
  found: readonly IFoundTouch[],
): IAppended {
  if (found.length === 0) return { staging, touches: [], seconds: [] };
  const keys: readonly string[] = momentKeys(staging);
  const numbers: ReadonlyMap<string, number> = new Map(
    staging.statements.map(({ address }, number) => [
      addressKey(address),
      number,
    ]),
  );
  const statements: IAutoMovieResolvedStatement[] = [...staging.statements];
  const moments: IAutoMovieResolvedMoment[] = [...staging.moments];
  const seconds: number[] = [];
  const touches: ITouch[] = [];
  const counts: Map<number, number> = new Map();
  for (const { meeting: name, moment, second, until, a, b } of found) {
    const meeting: number = numbers.get(name) ?? -1;
    const read: IAutoMovieResolvedStatement | undefined = staging.statements[meeting];
    if (read?.statement.type !== "meeting") continue;
    // Two that the pull parts at once only leave the touch with one speed.
    if (
      read.statement.law.type !== "stick" ||
      (until !== null &&
      until - second <= staging.staging.tolerance.time)
    ) {
      touches.push({ meeting, relation: -1, second, a, b });
      continue;
    }
    const count: number = counts.get(meeting) ?? 0;
    counts.set(meeting, count + 1);
    const address: IAutoMovieStagingAddress = {
      ...read.address,
      path: [...read.address.path, touchName(count)],
    };
    const pin = (side: "begin" | "end", at: number): number => {
      seconds.push(at);
      return moments.push({ statement: address, side, second: at, between: null, shift: 0 }) -
        1;
    };
    const known: number = moment === null ? -1 : keys.indexOf(moment);
    const relation: number = statements.push({
      address,
      location: read.location,
      statement: {
        type: "relation", id: address.path.at(-1)!, location: read.statement.location, during: read.statement.during,
        a: { type: "world" }, b: { type: "world" }, meet: "frames", hold: {},
      },
      from: known === -1 ? pin("begin", second) : known,
      to: until === null ? read.to : pin("end", until),
      cuts: read.cuts,
      frames: [a, b],
      bodies: new Int32Array(0),
      sets: [],
      statements: new Int32Array(0),
      moments: new Int32Array(0),
      coordinates: [],
      rank: AutoMovieKinematicsStagingReading.defaultRank({ of: "relation" }),
    }) - 1;
    touches.push({ meeting, relation, second, a, b });
  }
  return {
    staging: statements.length === staging.statements.length
      ? staging
      : { ...staging, statements, moments },
    touches,
    seconds,
  };
}

/** A staging with its touches. */
interface IAppended {
  /** The staging, with a relation for each two that stay together. */
  readonly staging: IAutoMovieResolvedStaging;

  /** The touches in the numbers of the staging. */
  readonly touches: readonly ITouch[];

  /** The seconds of the moments that were added, in their order. */
  readonly seconds: readonly number[];
}
