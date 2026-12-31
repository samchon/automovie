import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

/** A surface declaration in a leaf or frame. */
export type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
