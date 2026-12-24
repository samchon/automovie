import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSite,
} from "@automovie/interface";

/** A site of a rig by its number. The numbers are those of the order in which the rig states them. */
export function findSite(
  rig: IAutoMovieResolvedRig,
  site: number,
): IAutoMovieRigSite {
  return rig.rig.sites![site]!;
}
