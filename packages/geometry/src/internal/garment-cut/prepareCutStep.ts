import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ICutSource } from "./ICutSource";
import type { ICutSources } from "./ICutSources";

/**
 * Prepare one kind of step in the drafting of a piece, such as its runs.
 *
 * A step is done again only when something that it read has changed, so a fitting that moves
 * one unknown draws again just what follows from it. A place counts as the same while it is the
 * same record. A step that throws keeps nothing and throws again.
 *
 * @returns A function that takes the statements a step draws, what it can read, and the step. The
 *   first statement names the step.
 */
export function prepareCutStep<T>(): (
  of: readonly [object, ...object[]],
  sources: ICutSources,
  make: (sources: ICutSources) => T,
) => T {
  const kept: Map<object, IStep<T>> = new Map();
  return (of, sources, make) => {
    const known: IStep<T> | undefined = kept.get(of[0]);
    if (
      known &&
      known.of.every((statement, i) => statement === of[i]) &&
      holds(known.values, sources.values) &&
      holds(known.landmarks, sources.landmarks) &&
      holds(known.headings, sources.headings)
    )
      return known.result;
    const values: Map<string, number | undefined> = new Map();
    const landmarks: Map<string, IAutoMovieVector2 | undefined> = new Map();
    const headings: Map<string, IAutoMovieVector2 | undefined> = new Map();
    const result: T = make({
      values: watch(sources.values, values),
      landmarks: watch(sources.landmarks, landmarks),
      headings: watch(sources.headings, headings),
    });
    kept.set(of[0], { of, values, landmarks, headings, result });
    return result;
  };
}

/** What a step gave, with everything that it read. */
interface IStep<T> {
  readonly of: readonly object[];
  readonly values: ReadonlyMap<string, number | undefined>;
  readonly landmarks: ReadonlyMap<string, IAutoMovieVector2 | undefined>;
  readonly headings: ReadonlyMap<string, IAutoMovieVector2 | undefined>;
  readonly result: T;
}

/** Look values up and note each with its name. */
function watch<T>(
  source: ICutSource<T>,
  reads: Map<string, T | undefined>,
): ICutSource<T> {
  return {
    get: (name) => {
      const value: T | undefined = source.get(name);
      reads.set(name, value);
      return value;
    },
  };
}

/** Whether every noted name still has its value. */
function holds<T>(
  reads: ReadonlyMap<string, T | undefined>,
  source: ICutSource<T>,
): boolean {
  for (const [name, value] of reads)
    if (!Object.is(source.get(name), value)) return false;
  return true;
}
