import type {
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A resident triangle with original and represented corners. */
export interface IResidentTriangle extends IAutoMovieMeshQueryHierarchy.IEntry {
  /** Ordinal in the source triangle run. */
  id: number;

  /** Corners rounded only in Float32 mode. */
  vertices: IAutoMovieVector3[];

  /** Original binary64 corners used for attachment seats. */
  reference: IAutoMovieVector3[];
}
