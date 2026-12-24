import type { IAutoMovieResolvedStaging, IAutoMovieStagingResult } from "@automovie/interface";

import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import type { IWay } from "./IWay";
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
}

/**
 * Set the times, and let the declared seconds count before the limits of the rigs.
 *
 * A movement that is given less time than its limits need is played in the time that it has.
 * Only such a one loses its limits: first all do, and then each gets them back with which the
 * times still hold.
 *
 * @param solve Sets the times for some ways, with rows of keys whose limits do not count.
 */
export function freeTimes(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly ways: readonly IWay[];
  readonly solve: (ways: readonly IWay[], keys: ReadonlySet<number>) => IAutoMovieStagingResult<ITimed>;
}): IAutoMovieStagingResult<IFreed> {
  const { staging, solve } = props;
  const attempt = (free: ReadonlySet<number>): IAutoMovieStagingResult<Omit<IFreed, "findings">> => {
    const ways: readonly IWay[] = props.ways.map((way) => (free.has(way.statement) ? freeWay(way) : way));
    const keys: ReadonlySet<number> = new Set([...free].filter((number) => staging.statements[number]!.statement.type === "keys"));
    const timed: IAutoMovieStagingResult<ITimed> = solve(ways, keys);
    return timed.success ? { success: true, value: { timed: timed.value, ways, keys } } : timed;
  };

  const whole: ReturnType<typeof attempt> = attempt(new Set());
  if (whole.success) return { success: true, value: { ...whole.value, findings: [] } };
  const limited: readonly number[] = staging.statements.flatMap(({ statement }, number) =>
    statement.type === "keys" || props.ways.some((way) => way.statement === number) ? [number] : [],
  );
  let free: ReadonlySet<number> = new Set(limited);
  let found: ReturnType<typeof attempt> = attempt(free);
  if (!found.success) return whole;
  const findings: IPasses.IFinding[] = [];
  for (const number of limited) {
    const fewer: ReadonlySet<number> = new Set([...free].filter((one) => one !== number));
    // The last one alone has just been tried when it is the only one.
    const one: ReturnType<typeof attempt> = limited.length === 1 ? whole : attempt(fewer);
    if (one.success) {
      [free, found] = [fewer, one];
      continue;
    }
    const here: readonly (string | number)[] = locateStatement(staging.staging.statements, staging.statements[number]!.address);
    findings.push(...one.errors.map((error) => (error.segments.length === 0 ? { ...error, segments: here } : error)));
  }
  return { success: true, value: { ...found.value, findings } };
}
