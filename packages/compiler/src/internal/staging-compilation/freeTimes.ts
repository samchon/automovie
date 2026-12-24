import type { IAutoMovieResolvedStaging, IAutoMovieStagingResult } from "@automovie/interface";

import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import type { IWay } from "./IWay";
import { countErrors } from "./countErrors";
import { freeWay } from "./freeWay";
import { locateStatement } from "./locateStatement";

/** Times with the movements that had to leave the limits of their rigs for them. */
interface IFreed {
  readonly timed: ITimed;

  /** The ways, those without their limits that a stated second leaves too little time. */
  readonly ways: readonly IWay[];

  /** Numbers of the rows of keys whose limits do not count either. */
  readonly keys: ReadonlySet<number>;

  /** Which stated times and limits exclude each other. */
  readonly findings: readonly IPasses.IFinding[];

  /** How many contradictions the stated times have by themselves, without any limit. */
  readonly rings: number;
}

/**
 * Set the times, and let the declared seconds count before the limits of the rigs.
 *
 * A movement that is given less time than its limits need is played in the time that it has.
 * Only such a one loses its limits: first all do, and then each gets them back with which the
 * times still hold.
 *
 * Stated times that contradict each other without any limit are told, and the staging is played at
 * the seconds that miss them least. A limit then stays where it adds no further contradiction.
 *
 * @param solve Sets the times for some ways, with rows of keys whose limits do not count.
 */
export function freeTimes(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly ways: readonly IWay[];
  readonly solve: (ways: readonly IWay[], keys: ReadonlySet<number>) => IAutoMovieStagingResult<ITimed, ITimed | null>;
}): IAutoMovieStagingResult<IFreed> {
  const { staging, solve } = props;
  type Attempt = Pick<IFreed, "ways" | "keys"> & { readonly times: ReturnType<typeof solve> };
  const attempt = (free: ReadonlySet<number>): Attempt => {
    const ways: readonly IWay[] = props.ways.map((way) => (free.has(way.statement) ? freeWay(way) : way));
    const keys: ReadonlySet<number> = new Set([...free].filter((number) => staging.statements[number]!.statement.type === "keys"));
    return { ways, keys, times: solve(ways, keys) };
  };

  const whole: Attempt = attempt(new Set());
  if (whole.times.success)
    return { success: true, value: { ways: whole.ways, keys: whole.keys, timed: whole.times.value, findings: [], rings: 0 } };
  const limited: readonly number[] = staging.statements.flatMap(({ statement }, number) =>
    statement.type === "keys" || props.ways.some((way) => way.statement === number) ? [number] : [],
  );
  let free: ReadonlySet<number> = new Set(limited);
  let found: Attempt = limited.length === 0 ? whole : attempt(free);
  let timed: ITimed | null = found.times.value;
  if (timed === null) return { success: false, value: null, errors: whole.times.errors };
  const rings: number = countErrors(found.times);
  const findings: IPasses.IFinding[] = found.times.success ? [] : [...found.times.errors];
  for (const number of limited) {
    const fewer: ReadonlySet<number> = new Set([...free].filter((one) => one !== number));
    // The last one alone has just been tried when it is the only one.
    const one: Attempt = limited.length === 1 ? whole : attempt(fewer);
    const { times } = one;
    if (times.value !== null && countErrors(times) <= rings) {
      [free, found, timed] = [fewer, one, times.value];
      continue;
    }
    if (times.success) continue;
    const here: readonly (string | number)[] = locateStatement(staging.staging.statements, staging.statements[number]!.address);
    findings.push(...times.errors.map((error) => (error.segments.length === 0 ? { ...error, segments: here } : error)));
  }
  return { success: true, value: { ways: found.ways, keys: found.keys, timed, findings, rings } };
}
