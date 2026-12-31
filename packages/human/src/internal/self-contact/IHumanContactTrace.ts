import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanMaterialCoordinate,
} from "@automovie/interface";

import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import type { IHumanEdgeInterval } from "../skin-net/IHumanEdgeInterval";
import type { IHumanRimAddress } from "../skin-net/IHumanRimAddress";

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
    readonly rims?: readonly IHumanRimAddress[];
    /** From this corner to the next. Null marks conflicting lineage. */
    readonly interval?: IHumanEdgeInterval | null;
    /** Direction of this edge with respect to the exposed cutter face. */
    readonly cut?: {
      readonly owner: string;
      readonly occurrence: IHumanSurfaceNet.ICut["occurrence"];
      readonly forward: boolean;
    };
  }[];
  /** A changed direction on an otherwise unchanged local triangle. */
  readonly normalOnly: boolean | null;
}
