import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** The number of an end of the rig, -1 when it has none of this name. */
export function findRigEnd(rig: IAutoMovieResolvedRig, id: string): number {
  return rig.rig.ends?.findIndex((end) => end.id === id) ?? -1;
}
