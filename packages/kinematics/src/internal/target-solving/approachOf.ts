import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingApproach,
  IAutoMovieStagingPaceEased,
} from "@automovie/interface";

import type { IApproach } from "./IApproach";
import { PLAIN_APPROACH } from "./PLAIN_APPROACH";

/**
 * Read how a goal or the begin of a relation is approached, or `null` when it does not say.
 *
 * What a statement names stands in lists in the order of its fields. The names of an
 * approach are found from the end of these lists, because less follows them than precedes.
 */
export function approachOf(
  { statement, moments, coordinates }: IAutoMovieResolvedStatement,
): IApproach | null {
  let approach: Approach | undefined;
  let lastMoment: number = moments.length;
  let lastCoordinate: number = coordinates.length;
  if (statement.type === "goal") {
    approach = statement.approach;
    lastCoordinate -= statement.by?.length ?? 0;
  } else if (statement.type === "relation") {
    approach = statement.begin?.approach;
    const behind: Approach | undefined = statement.end?.approach;
    lastMoment -= momentsOf(behind) + keysOf(statement.lead);
    if (statement.load !== undefined)
      lastMoment -=
        keysOf(statement.load.type === "share" ? statement.load.share : statement.load.normal);
    lastCoordinate -=
      (statement.end?.stiff?.length ??
      0) + (behind?.own?.length ??
      0);
  }
  if (approach === undefined) return null;

  let moment: number = lastMoment - momentsOf(approach);
  let coordinate: number = lastCoordinate - (approach.own?.length ?? 0);
  const from: number | null = approach.from === undefined
    ? null
    : moments[moment++]!;
  const pace: IApproach.IPace = paceOf(approach.pace);
  return {
    from,
    pace,
    overlap: approach.overlap ?? PLAIN_APPROACH.overlap,
    own: (approach.own ?? []).map((own): IApproach.IOwn => {
      const { body, coordinates: numbers, shares }: IAutoMovieResolvedCoordinateUse = coordinates[coordinate++]!;
      return {
        body,
        coordinates: numbers,
        from: own.from === undefined ? null : moments[moment++]!,
        later: own.later ?? 0,
        pace: own.pace === undefined ? pace : paceOf(own.pace),
        beside: (own.beside ?? []).map(
          ({ change, pace: other }): IApproach.IBeside => ({
            from: moments[moment++]!,
            to: moments[moment++]!,
            change: Float64Array.from(
              numbers,
              (_, part) => change * (shares?.[part] ?? 1 / numbers.length),
            ),
            peak: paceOf(other).peak,
          }),
        ),
      };
    }),
  };
}

type Approach = AutoMovieResolvedNumbers<IAutoMovieStagingApproach>;

function paceOf(
  pace: AutoMovieResolvedNumbers<IAutoMovieStagingPaceEased> | undefined,
): IApproach.IPace {
  return {
    peak: pace?.peak ?? PLAIN_APPROACH.pace.peak,
    passes: pace?.passes ?? PLAIN_APPROACH.pace.passes,
  };
}

/** How many moments an approach names. */
function momentsOf(approach: Approach | undefined): number {
  if (approach === undefined) return 0;
  return (approach.own ?? []).reduce(
    (sum, own) => sum + (own.from === undefined ? 0 : 1) + 2 * (own.beside?.length ?? 0),
    approach.from === undefined ? 0 : 1,
  );
}

/** How many moments a value names that changes over time. */
function keysOf(scalar: unknown): number {
  return typeof scalar === "object" && scalar !== null && "keys" in scalar && Array.isArray(scalar.keys)
    ? scalar.keys.length
    : 0;
}
