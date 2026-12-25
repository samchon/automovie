import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigCouplingRod,
} from "@automovie/interface";

/** Write a crank and its rod with the numbers of their two coordinates, as if they always bind. */
export function writeRigRod(
  { crank, rod, offset = 0, dead = 0, holds }: IAutoMovieRigCouplingRod,
  leader: number,
  follower: number,
): IAutoMovieResolvedRig.IRod {
  return {
    type: "rod",
    leader,
    follower,
    crank,
    rod,
    offset,
    dead,
    ...(holds === undefined ? {} : { holds }),
  };
}
