import type { IAutoMovieModelProducts } from "@automovie/interface";

/** The tables that a provider calculates beside the drawing of a model. One that is absent is read from the drawing. */
export type IModelTables = Partial<
  Pick<
    IAutoMovieModelProducts,
    | "features"
    | "joints"
    | "solids"
    | "forms"
    | "contacts"
    | "sites"
    | "affordances"
    | "convexCells"
    | "masses"
    | "moments"
    | "unweighed"
    | "properties"
    | "dimensions"
    | "statedRig"
    | "substances"
    | "frictions"
    | "yields"
    | "fractures"
    | "lines"
    | "beams"
    | "drag"
    | "outcome"
    | "restitution"
  >
>;
