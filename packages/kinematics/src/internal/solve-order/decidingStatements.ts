import type {
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { prepareOrder } from "./prepareOrder";
import { unknownNumbers } from "./unknownNumbers";

/**
 * Leave of some statements that hold together those on which some unknowns depend.
 *
 * A body that a relation carries has no unknown of its own to look for, so here every
 * relation counts as one that is solved. An addition lies over what the others decide, so it stands
 * in no part. It is left when it moves one of the unknowns.
 *
 * @param order Orders the statements of this staging.
 * @param active Numbers of the statements that hold.
 * @returns Numbers of the statements that are left, rising.
 */
export function decidingStatements(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  reads: IAutoMovieResolvedReads,
  order: ReturnType<typeof prepareOrder>,
  active: readonly number[],
  unknowns: ReadonlySet<number>,
): readonly number[] {
  const isAddition = (statement: number): boolean => staging.statements[statement]!.statement.type ===
    "addition";
  const all: Int32Array = Int32Array.from(
    active.filter((one: number): boolean => isAddition(one) === false),
  );
  const { parts, given }: IAutoMovieResolvedOrder = order({
    active: all,
    open: null,
    rows: all,
  });
  const found: Set<number> = new Set<number>();
  const wanted: Set<number> = new Set<number>(unknowns);
  const awaited: Set<number> = new Set<number>();
  // Each part stands behind those that it takes from, so one way back finds them all.
  for (let index: number = parts.length - 1; index >= 0; --index) {
    const part: IAutoMovieResolvedPart = parts[index]!;
    const own: readonly number[] = part.unknowns.flatMap((one) =>
      unknownNumbers(roots, one),
    );
    if (
      awaited.has(index) === false &&
      own.some((one: number): boolean => unknowns.has(one)) === false
    )
      continue;
    for (const before of part.after) awaited.add(before);
    for (const statement of part.statements) found.add(statement);
    for (const one of own) wanted.add(one);
  }
  for (const statement of [...given, ...active.filter(isAddition)])
    if (
      reads.statements[statement]!.unknowns.some((one): boolean => unknownNumbers(roots, one).some((
      unknown: number,
    ): boolean => wanted.has(unknown)))
    )
      found.add(statement);
  return Array.from(found).sort((a: number, b: number): number => a - b);
}
