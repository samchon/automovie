import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsPosePrice } from "../../services/AutoMovieKinematicsPosePrice";
import type { IFinding } from "./IFinding";
import type { IOpenSet } from "./IOpenSet";
import { couplingCoordinates } from "./couplingCoordinates";
import { meetsTime } from "./meetsTime";
import { statementInterval } from "./statementInterval";
import { statementRows } from "./statementRows";

/** Rounds until a pose stays still, as 95 of 100 solves needed them near a base in a trial, and without one. */
const ROUNDS = { near: 3, far: 8 } as const;

/**
 * Price one solve of a span: a round of its size times the usual count of rounds.
 *
 * It orders independent work and stands in the report. It decides nothing.
 */
export function priceSpan(
  { staging, schedule }: AutoMovieKinematicsBaseChecking.IProps,
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
  open: IOpenSet,
  findings: readonly IFinding[],
  time: IAutoMovieMotionInterval,
): IAutoMovieStagingResult<number> {
  const statements: readonly IAutoMovieResolvedStatement[] = [...open.statements].map(
    (number: number) => staging.statements[number]!,
  );
  let freedoms: number = 0;
  let links: number = 0;
  let rows: number = statements.reduce(
    (sum: number, one: IAutoMovieResolvedStatement): number => sum + statementRows(one),
    0,
  );
  rows += findings.filter(({ statement }): boolean => statement < 0).length;
  for (const { body, root, coordinates } of unknowns) {
    const { rig } = staging.bodies[body]!;
    freedoms += (root ? 6 : 0) + coordinates.length;
    links +=
      (root ? 1 : 0) + new Set(Array.from(coordinates, (
      one: number,
    ): number => rig.coordinates[one]!.link)).size;
    rows +=
      rig.couplings.filter((coupling): boolean => couplingCoordinates(rig, coupling).some((
      one: number,
    ): boolean => coordinates.includes(one))).length;
  }
  const near: boolean = unknowns.every(({ body }): boolean =>
    staging.statements.some((one: IAutoMovieResolvedStatement): boolean => {
      const interval: IAutoMovieMotionInterval | null = one.statement.type === "base" && one.bodies[0] === body
        ? statementInterval(one, schedule)
        : null;
      return interval !== null && meetsTime(interval, time);
    }),
  );
  const ranks: number = new Set(statements.map(({ rank }) => rank)).size;
  const round = AutoMovieKinematicsPosePrice.price({
    freedoms,
    rows,
    ranks,
    links,
  });
  return round.success
    ? { success: true, value: round.value * (near ? ROUNDS.near : ROUNDS.far) }
    : round;
}
