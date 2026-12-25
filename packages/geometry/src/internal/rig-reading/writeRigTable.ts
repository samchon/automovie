import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";

/** Write a table with the numbers of its two coordinates, as if it always binds. */
export function writeRigTable(
  { rows, repeats, holds }: IAutoMovieRigCouplingTable,
  leader: number,
  follower: number,
): IAutoMovieResolvedRig.ITable {
  return {
    type: "table",
    leader,
    follower,
    rows: Float64Array.from(
      rows.flatMap((row): readonly number[] => [row.leader, row.follower]),
    ),
    ...(repeats === undefined ? {} : { repeats }),
    ...(holds === undefined ? {} : { holds }),
  };
}
