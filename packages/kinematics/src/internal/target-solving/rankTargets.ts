import type { IAutoMovieResolvedReads } from "@automovie/interface";

import type { ITarget } from "./ITarget";

/**
 * Tell in which pass each target is solved, so that an inner point goes before an outer one.
 *
 * A point is an inner one of another when everything that moves it moves the other too. Its
 * way between two targets of its own is then known when the outer point asks for a pose at a
 * second between them. Every other target is of the first pass.
 *
 * @returns One number for each target, 0 for the first pass.
 */
export function rankTargets(
  reads: Pick<IAutoMovieResolvedReads, "statements">,
  targets: readonly Pick<ITarget, "second" | "statements">[],
): readonly number[] {
  const sets: Map<number, ReadonlySet<string>> = new Map();
  for (const { statements } of targets)
    for (const statement of statements)
      sets.set(
        statement,
        new Set(
          reads.statements[statement]!.may.flatMap(({ body, coordinates }) =>
            Array.from(coordinates, (coordinate) => `${body}/${coordinate}`),
          ),
        ),
      );
  const isInner = (inner: number, outer: number): boolean => {
    const own: ReadonlySet<string> = sets.get(inner)!;
    const whole: ReadonlySet<string> = sets.get(outer)!;
    return own.size > 0 &&
      own.size < whole.size &&
      [...own].every((one) => whole.has(one));
  };
  // An inner statement moves with fewer joints each time, so the walk ends.
  const rank = (outer: number, second: number): number => {
    const inner = targets.flatMap((target) =>
      target.statements.filter((one) => isInner(one, outer)).map(
        (statement) => ({ statement, second: target.second }),
      ),
    );
    const isBetween: boolean =
      inner.some((one) => one.second < second) &&
      inner.some((one) => one.second > second) &&
      !inner.some((one) => one.second === second);
    return isBetween
      ? 1 + Math.max(...inner.map((one) => rank(one.statement, one.second)))
      : 0;
  };
  return targets.map(({ second, statements }) =>
    Math.max(0, ...statements.map((statement) => rank(statement, second))),
  );
}
