import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import type { IOpenSet } from "./IOpenSet";
import { couplingCoordinates } from "./couplingCoordinates";
import { meetsTime } from "./meetsTime";
import { statementInterval } from "./statementInterval";
import { wantedPlace } from "./wantedPlace";

/**
 * Add to an open set every statement and coupling that reads something in it, with all
 * that they let move, until nothing joins.
 *
 * Only the names and the joints decide it. No miss, no price and no solve is read, so a
 * target that moves a little opens what it opened before. A statement for which a
 * coordinate is only the place of its target does not join, since it follows afterwards. Nor does
 * an addition on a frame before anybody asks a place for that frame.
 *
 * @param roots Number of the root of each body.
 * @param placed Numbers of what something decides in the time that is corrected.
 * @param time Seconds in which a statement has to count to join.
 */
export function growOpenSet(
  props: AutoMovieKinematicsBaseChecking.IProps,
  roots: Int32Array,
  placed: ReadonlySet<number>,
  time: IAutoMovieMotionInterval,
  begin: IOpenSet,
): IOpenSet {
  const { staging, schedule, reads }: AutoMovieKinematicsBaseChecking.IProps = props;
  const unknowns: Set<number> = new Set(begin.unknowns);
  const statements: Set<number> = new Set(begin.statements);
  const ties: (readonly number[])[] = staging.bodies.flatMap(
    ({ rig }, body: number): number[][] =>
      rig.couplings.map((coupling): number[] =>
        couplingCoordinates(rig, coupling).map(
          (one: number): number => roots[body]! + 1 + one,
        ),
      ),
  );
  const waiting: { readonly number: number; readonly may: readonly number[] }[] = staging.statements.flatMap((
    one,
    number: number,
  ) => {
    const interval: IAutoMovieMotionInterval | null = statementInterval(one, schedule);
    const may: readonly number[] = reads.statements[number]!.may.flatMap((
      unknown,
    ) => unknownNumbers(roots, unknown));
    if (interval === null || may.length === 0 || !meetsTime(interval, time))
      return [];
    const { statement } = one;
    const asks: boolean = statement.type !== "addition" || statement.on.some((
      { type },
      target: number,
    ): boolean => type === "frame" && wantedPlace(props, number, target) !== null);
    return asks ? [{ number, may }] : [];
  });
  const open = (numbers: readonly number[]): boolean => {
    const before: number = unknowns.size;
    for (const number of numbers) if (!placed.has(number)) unknowns.add(number);
    return unknowns.size > before;
  };
  for (let grows: boolean = true; grows; ) {
    grows = false;
    for (const tie of ties)
      if (
      tie.some((number: number): boolean => unknowns.has(number)) &&
      open(tie)
    )
      grows = true;
    for (const { number, may } of waiting) {
      if (
        !statements.has(number) &&
        !may.some((one: number): boolean => unknowns.has(one))
      )
        continue;
      statements.add(number);
      if (open(may)) grows = true;
    }
  }
  return { unknowns, statements };
}
