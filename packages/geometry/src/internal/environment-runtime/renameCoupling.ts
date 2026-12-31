import type { IAutoMovieEnvironmentCoupling } from "@automovie/interface";

/** The same coupling with other names for the joints that it ties. */
export function renameCoupling(
  coupling: IAutoMovieEnvironmentCoupling.IResolved,
  name: (
    joint: IAutoMovieEnvironmentCoupling.IJoint,
  ) => IAutoMovieEnvironmentCoupling.IJoint,
): IAutoMovieEnvironmentCoupling.IResolved;
export function renameCoupling(
  coupling: IAutoMovieEnvironmentCoupling,
  name: (
    joint: IAutoMovieEnvironmentCoupling.IJoint,
  ) => IAutoMovieEnvironmentCoupling.IJoint,
): IAutoMovieEnvironmentCoupling;
export function renameCoupling(
  coupling: IAutoMovieEnvironmentCoupling,
  name: (
    joint: IAutoMovieEnvironmentCoupling.IJoint,
  ) => IAutoMovieEnvironmentCoupling.IJoint,
): IAutoMovieEnvironmentCoupling {
  if (coupling.type === "table")
    return { ...coupling, leader: name(coupling.leader), follower: name(coupling.follower) };
  const { terms, holds, ...sum } = coupling;
  return {
    ...sum,
    terms: terms.map(({ coordinate, times, ...term }) => ({
      ...term,
      coordinate: name(coordinate),
      ...(times && { times: name(times) }),
    })),
    ...(holds && { holds: name(holds) }),
  };
}
