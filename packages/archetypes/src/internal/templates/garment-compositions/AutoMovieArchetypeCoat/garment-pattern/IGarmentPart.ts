import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** What one part of a garment, such as a collar, adds to the whole declaration. */
export interface IGarmentPart
  extends Pick<IAutoMovieGarmentDeclaration, "pieces">,
    Partial<
      Pick<
        IAutoMovieGarmentDeclaration,
        | "figures"
        | "unknowns"
        | "solve"
        | "seams"
        | "overlays"
        | "folds"
        | "closures"
        | "finishes"
        | "sites"
        | "solids"
        | "limits"
      >
    > {}
