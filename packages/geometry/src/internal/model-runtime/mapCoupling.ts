import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingTie,
} from "@automovie/interface";

/**
 * The same coupling between other coordinates, balls, links and sites.
 *
 * @param id The new id of the coupling itself.
 * @param name The new name of a ball that swings, or of a link or a site that a loop joins.
 * @param coordinate What a coordinate becomes.
 */
export function mapCoupling(
  row: IAutoMovieRigCoupling,
  id: string,
  name: (id: string) => string,
  coordinate: (coordinate: IAutoMovieRigCoordinate) => IAutoMovieRigCoordinate,
): IAutoMovieRigCoupling {
  switch (row.type) {
    case "sum":
      return {
        ...row,
        ...tie(row),
        id,
        terms: row.terms.map((term) => ({
          ...term,
          coordinate: coordinate(term.coordinate),
          ...(term.times && { times: coordinate(term.times) }),
        })),
        ...(row.holds && { holds: coordinate(row.holds) }),
      };
    case "table":
      return {
        ...row,
        ...tie(row),
        id,
        leader: coordinate(row.leader),
        follower: coordinate(row.follower),
      };
    case "rod":
      return {
        ...row,
        ...tie(row),
        id,
        leader: coordinate(row.leader),
        follower: coordinate(row.follower),
      };
    case "swing":
      return {
        ...row,
        ...tie(row),
        id,
        ball: name(row.ball),
        follower: coordinate(row.follower),
      };
    case "loop":
      return { ...row, id, a: name(row.a), b: name(row.b) };
    case "latch":
      return { ...row, id, locked: coordinate(row.locked), by: coordinate(row.by) };
  }

  function tie(
    { while: conditions }: IAutoMovieRigCouplingTie,
  ): Pick<IAutoMovieRigCouplingTie, "while"> {
    return conditions
      ? {
          while: conditions.map((condition) => ({
            ...condition,
            coordinate: coordinate(condition.coordinate),
          })),
        }
      : {};
  }
}
