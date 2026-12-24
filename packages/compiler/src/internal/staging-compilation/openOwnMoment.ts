import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/**
 * Leave out what is kept from the very moment that is solved.
 *
 * A direction that keeps the value it has at this moment asks nothing of the pose here,
 * and every later pose reads it from this one. A frame that stays where it is now is met
 * by any pose, so its statement counts from the next moment on.
 */
export function openOwnMoment(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly reads: IAutoMovieResolvedReads;
  readonly seconds: Float64Array;
  readonly active: Int32Array;
  readonly second: number;
}): IOpened {
  const { staging, reads, seconds, second } = props;
  const changed: Map<number, IAutoMovieResolvedStatement> = new Map();
  const met: Set<number> = new Set();
  for (const number of props.active) {
    const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
    let hold: AutoMovieResolvedNumbers<IAutoMovieDirections> | null = null;
    for (const { moment, of } of reads.statements[number]!.values) {
      if (seconds[moment] !== second) continue;
      if (of.type === "frame") met.add(number);
      else if (resolved.statement.type === "relation")
        hold =
          { ...(hold ?? resolved.statement.hold), [of.direction]: { type: "open" } };
    }
    if (hold !== null && resolved.statement.type === "relation")
      changed.set(number, { ...resolved, statement: { ...resolved.statement, hold } });
  }
  return {
    staging:
      changed.size === 0
        ? staging
        : { ...staging, statements: staging.statements.map((one, number) => changed.get(number) ?? one) },
    active: props.active.filter((number) => !met.has(number)),
  };
}

/** The statements that hold at a second, as they count there. */
interface IOpened {
  readonly staging: IAutoMovieResolvedStaging;
  readonly active: Int32Array;
}
