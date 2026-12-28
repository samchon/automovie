import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingTie,
} from "@automovie/interface";

/**
 * The same coupling with other names.
 *
 * @param name The new name of a joint, share, channel, link or site.
 * @param id The new id of the coupling itself.
 * @param coordinateName Resolves coordinates independently of link names.
 */
export function renameCoupling(
  row: IAutoMovieRigCoupling,
  name: (id: string) => string,
  id: string,
  coordinateName: (id: string) => string = name,
): IAutoMovieRigCoupling {
  switch (row.type) {
    case "sum":
      return {
        ...row,
        ...tie(row),
        id,
        terms: row.terms.map((term) => ({
          ...term,
          coordinate: at(term.coordinate),
          ...(term.times && { times: at(term.times) }),
        })),
        ...(row.holds && { holds: at(row.holds) }),
      };
    case "table":
      return {
        ...row,
        ...tie(row),
        id,
        leader: at(row.leader),
        follower: at(row.follower),
      };
    case "rod":
      return {
        ...row,
        ...tie(row),
        id,
        leader: at(row.leader),
        follower: at(row.follower),
      };
    case "swing":
      return {
        ...row,
        ...tie(row),
        id,
        ball: name(row.ball),
        follower: at(row.follower),
      };
    case "loop":
      return { ...row, id, a: name(row.a), b: name(row.b) };
    case "latch":
      return { ...row, id, locked: at(row.locked), by: at(row.by) };
  }

  function at(coordinate: IAutoMovieRigCoordinate): IAutoMovieRigCoordinate {
    return { ...coordinate, of: coordinateName(coordinate.of) };
  }

  function tie(
    { while: conditions }: IAutoMovieRigCouplingTie,
  ): Pick<IAutoMovieRigCouplingTie, "while"> {
    return conditions
      ? {
          while: conditions.map((condition) => ({
            ...condition,
            coordinate: at(condition.coordinate),
          })),
        }
      : {};
  }
}
