import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** What one part of a garment, such as a collar, adds to the whole declaration. */
export interface IGarmentPart
  extends Pick<IAutoMovieGarmentDeclaration, "pieces" | "seams">,
    Partial<
      Pick<
        IAutoMovieGarmentDeclaration,
        "figures" | "unknowns" | "solve" | "closures" | "sites" | "limits"
      >
    > {}
