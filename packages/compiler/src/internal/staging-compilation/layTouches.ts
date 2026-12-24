import type {
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAddress,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IFoundTouch } from "./IFoundTouch";
import type { ILeg } from "./ILeg";
import type { ILegRead } from "./ILegRead";
import type { IPasses } from "./IPasses";
import type { ITouch } from "./ITouch";
import { addressKey } from "./addressKey";
import { momentKeys } from "./momentKeys";

/** The rank of a relation for which the author states none. */
const RANK: number = 100;

/** A reading with what its touches add to it. */
interface ILaid extends ILegRead {
  readonly leg: ILeg;
  readonly touches: readonly ITouch[];
}

/**
 * Write the touches that were found into the reading of a staging.
 *
 * Two that stick stay together where they first touch. So a relation joins them from then on, as if
 * the author had stated it. It stands behind all declared statements and its moments behind all
 * declared ones, so these keep their numbers. Its address is that of the statement which lets both
 * stick with one more step, so whatever is wrong with it is told there.
 *
 * A touch of solid bodies is a push at one second. It needs neither a statement nor a moment.
 *
 * @todo Find the touches of a movement without some statements for that movement alone. It keeps those
 *   of the whole staging now, although both may not touch there. Where such a movement is read, that is told.
 *
 * @returns Without touches the same reading.
 */
export function layTouches(props: ILegRead & {
  readonly passes: Pick<IPasses, "findReads">;
  readonly leg: ILeg;
  readonly touches: readonly IFoundTouch[];
}): IAutoMovieStagingResult<ILaid> {
  const { passes, staging, reads, leg } = props;
  if (props.touches.length === 0) return { success: true, value: { staging, reads, leg, touches: [] } };
  const keys: readonly string[] = momentKeys(staging);
  const numbers: ReadonlyMap<string, number> = new Map(staging.statements.map(({ address }, number) => [addressKey(address), number]));
  const statements: IAutoMovieResolvedStatement[] = [...staging.statements];
  const moments: IAutoMovieResolvedMoment[] = [...staging.moments];
  const touches: ITouch[] = [];
  const counts: Map<number, number> = new Map();
  for (const { meeting: name, moment, second, until, a, b } of props.touches) {
    const meeting: number = numbers.get(name) ?? -1;
    const read: IAutoMovieResolvedStatement | undefined = staging.statements[meeting];
    if (read?.statement.type !== "meeting") continue;
    // Two that the pull parts at once only leave the touch with one speed.
    if (read.statement.law.type !== "stick" || (until !== null && until - second <= staging.staging.tolerance.time)) {
      touches.push({ meeting, relation: -1, second, a, b });
      continue;
    }
    const count: number = counts.get(meeting) ?? 0;
    counts.set(meeting, count + 1);
    const address: IAutoMovieStagingAddress = { ...read.address, path: [...read.address.path, `touch-${count}`] };
    const pin = (side: "begin" | "end", at: number): number => moments.push({ statement: address, side, second: at, between: null, shift: 0 }) - 1;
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
      rank: RANK,
    }) - 1;
    touches.push({ meeting, relation, second, a, b });
  }
  if (statements.length === staging.statements.length) return { success: true, value: { staging, reads, leg, touches } };

  const laid: ILegRead["staging"] = { ...staging, statements, moments };
  const passed: Map<string, number> = new Map(leg.passed);
  for (const [moment, key] of momentKeys(laid).entries()) {
    const { second }: IAutoMovieResolvedMoment = moments[moment]!;
    if (moment >= staging.moments.length && second !== null && second <= leg.second) passed.set(key, second);
  }
  const found: IAutoMovieStagingResult<IAutoMovieResolvedReads> = passes.findReads(`${staging.staging.id}/touches`, { staging: laid });
  return found.success ? { success: true, value: { staging: laid, reads: found.value, leg: { ...leg, passed }, touches } } : found;
}
