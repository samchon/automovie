import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanMaterialCoordinate,
} from "@automovie/interface";


/** One selected face, local to a single prepared part and inspection pose. */
export interface IHumanContactTrace {
  readonly part: string;
  /** Triangle ordinal within this part and this preparation only. */
  readonly triangle: number;
  readonly region: string;
  readonly topology: AutoMovieGeometryMeshInspectionOperations.IRegionContactFaceEvidence;
  /** Directed rest and posed corners in figure metres. */
  readonly corners: readonly {
    readonly vertex: number;
    readonly rest: AutoMovieVector3Tuple;
    readonly posed: AutoMovieVector3Tuple;
    readonly material: IAutoMovieHumanMaterialCoordinate | null;
  }[];
  /** A changed direction on an otherwise unchanged local triangle. */
  readonly normalOnly: boolean | null;
}
