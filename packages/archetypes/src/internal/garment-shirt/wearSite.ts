import type { IAutoMovieGarmentDeclaration, IAutoMovieGarmentSite } from "@automovie/interface";

/** The mouth the wearer's trunk goes into, from the hem up to the shoulders. */
export function wearSite(torso: IAutoMovieGarmentDeclaration.Coordinate): IAutoMovieGarmentSite {
  return {
    type: "socket",
    id: "wear",
    depth: torso,
    at: { type: "opening", opening: "hem" },
  };
}
