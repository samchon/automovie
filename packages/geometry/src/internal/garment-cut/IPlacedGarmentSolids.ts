import type {
  IAutoMovieMaterial,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The solids of a garment on its cloth, as parts of a model. */
export interface IPlacedGarmentSolids {
  /** One part per form, in the order of the solids and of their forms. */
  readonly parts: readonly IAutoMovieModelPart[];

  /** For each part, the point of the cloth in metres that carries it. */
  readonly carriers: readonly IAutoMovieVector3[];

  /** Materials that the parts name. */
  readonly materials: readonly IAutoMovieMaterial[];

  /** Solids that have no place, in their order. Empty: all are among the parts. */
  readonly omitted: readonly IPlacedGarmentSolids.IOmitted[];
}

export namespace IPlacedGarmentSolids {
  /** A solid that is not among the parts. */
  export interface IOmitted {
    /** Id of the solid. */
    readonly solid: string;

    /** Id of the site that it follows. */
    readonly site: string;

    /**
     * `missing`: the sewn cloth has no such site. `folded`: the site has no frame, because its
     * face or its mouth is folded to nothing.
     */
    readonly reason: "missing" | "folded";
  }
}
