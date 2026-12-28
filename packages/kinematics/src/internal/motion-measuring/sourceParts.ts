import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import { holdsAt } from "../staged-motion/holdsAt";
import { partsOfStatement } from "../staging-reading/partsOfStatement";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";
import { findRelation } from "./findRelation";
import { nameStatement } from "./nameStatement";

/**
 * A measure of a relation in all times that its exclusions leave, read in the part that holds.
 *
 * @param statement Number of the first part.
 * @param prepare Prepares the measure of one part by its number.
 */
export function sourceParts(
  context: IMeasureContext,
  statement: number,
  unit: AutoMovieStagingUnit,
  interval: IAutoMovieMotionInterval,
  prepare: (part: number) => IMeasureSource,
): IMeasureSource {
  const numbers: readonly number[] = partsOfStatement(context.staging.statements, statement);
  if (numbers.length === 1) return prepare(statement);
  const parts: readonly IPart[] = numbers.flatMap((number): readonly IPart[] => {
    const relation: IAutoMovieStagedRelation | null = findRelation(context, number);
    return relation === null || relation.interval.start > interval.end || relation.interval.end < interval.start
      ? []
      : [{ during: relation.interval, source: prepare(number) }];
  });
  const absent: IMeasureOpen = {
    type: "open",
    missing: `relation ${nameStatement(context.staging.statements[statement]!.address)}`,
    halve: false,
  };
  const partAt = (second: number, side: AutoMovieCompilerSide): IPart | undefined =>
    parts.find(({ during }): boolean => holdsAt(during, second, side));
  return {
    unit,
    cuts: parts.flatMap(({ during, source }): readonly number[] => [during.start, during.end, ...source.cuts]),
    enclose: (start, end, before) => {
      const part: IPart | undefined = partAt(start, "right") ??
        (start === end ? partAt(start, "left") : undefined);
      return part === undefined
        ? absent
        : part.source.enclose(start, end, part.during.start < start ? before : null);
    },
    read: (second, side) => partAt(second, side)?.source.read(second, side) ?? absent,
  };
}

/** One time of the relation and the measure in it. */
interface IPart {
  readonly during: IAutoMovieMotionInterval;
  readonly source: IMeasureSource;
}
