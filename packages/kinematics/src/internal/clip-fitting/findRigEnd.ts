import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Index declared ends once for each pass over a list of contacts or tips. */
export function findRigEnd(rig: IAutoMovieResolvedRig): (id: string) => number {
  const ends = new Map(rig.rig.ends?.map(({ id }, index) => [id, index]));
  return (id) => ends.get(id) ?? -1;
}
