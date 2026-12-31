import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingChoice } from "./IReadingChoice";
import type { IReadingTrial } from "./IReadingTrial";
import { findStop } from "./findStop";

/**
 * Warn of a moment that nothing fixes or reads, and of a value of a manner that no number
 * reads. A reader in a group that can still be taken counts.
 */
export function warnUnused(
  reading: IReading,
  bodies: readonly IAutoMovieResolvedBody[],
  statements: readonly IAutoMovieResolvedStatement[],
  choices: readonly IReadingChoice[],
  end: number,
): void {
  const { report, entries, usedValues } = reading;
  const trials: readonly IReadingTrial[] = choices.flatMap(
    (choice): readonly IReadingTrial[] => choice.trials,
  );
  const known: readonly IReading[] = [
    reading,
    ...trials.map((trial): IReading => trial.reading),
  ];
  const read: ReadonlySet<number> = new Set([
    end,
    ...bodies.flatMap(({ from, to, layers = [], fittings = [] }): readonly number[] => [
      ...fittings.flatMap((fit) => [fit.from, fit.to]),
      from, to, ...layers.flatMap(({ lays }) => lays.flatMap((
        { begin, end: last },
      ) => [begin, last])),
    ]),
    ...[...statements, ...choices.flatMap(({ when }) => when.flatMap((one) => (one === null ? [] : [one]))), ...trials.flatMap((
      trial,
    ) => trial.statements)]
      .flatMap((one): readonly number[] => Array.from(one.moments)),
    ...entries.flatMap((entry): readonly number[] => (entry.number < 0 ? [findStop(reading, entry)] : [])),
    ...known.flatMap((one) => one.moments).flatMap((
      { between }: IAutoMovieResolvedMoment,
    ): readonly number[] => (between === null ? [] : [between.from, between.to])),
    ...known.flatMap((one) => one.durations).flatMap((
      { from, to, prefers }: IAutoMovieResolvedDuration,
    ): readonly number[] =>
      prefers !== null && typeof prefers !== "number" && prefers.type === "curve" ? [from, to, ...prefers.keys.map((
        { moment },
      ): number => moment)] : [from, to]),
  ]);
  for (const { node, moment, segments } of entries) {
    if (
      node.type === "instant" &&
      node.at === undefined &&
      read.has(moment) === false
    )
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        warning: true, kind: "missing", segments, value: node.id, expected: "A bound, a second or a reader",
        reason: `Nothing fixes "${node.id}" and nothing happens at it.`, fix: "State its bounds, or remove it.",
      });
    if (node.type === "manner")
      node.values?.forEach(({ name }, index: number): void => {
        if (usedValues.has(`${segments.join(".")} ${name}`) === false)
          AutoMovieGeometryRigReadingOperations.addFinding(report, {
            warning: true, kind: "unsupported", segments: [...segments, "values", index], value: name, expected: "A value that a table reads",
            reason: `No number of a statement reads "${name}".`, fix: "Read it in a table, or remove it.",
          });
      });
  }
}
