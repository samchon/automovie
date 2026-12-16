import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanMaterialCoordinate,
} from "@automovie/interface";

import type { IHumanContactFaceEvidence } from "./IHumanContactFaceEvidence";

/** One selected face, local to a single prepared part and inspection pose. */
export interface IHumanContactTrace {
  readonly part: string;
  /** Triangle ordinal within this part and this preparation only. */
  readonly triangle: number;
  readonly region: string;
  readonly topology: IHumanContactFaceEvidence;
  /** Directed rest and posed corners in figure metres. */
  readonly corners: readonly {
    readonly vertex: number;
    readonly rest: AutoMovieVector3Tuple;
    readonly posed: AutoMovieVector3Tuple;
    readonly material: IAutoMovieHumanMaterialCoordinate | null;
  }[];
  /** A changed direction on an otherwise unchanged local triangle. */
  readonly normalOnly: boolean | null;
  /** Only a live construction reader can certify an operation occurrence. */
  readonly producer:
    | { readonly kind: "unknown" | "ambiguous" }
    | { readonly kind: "bound"; readonly rows: readonly IAutoMovieConstructionRealization.IVertex[] };
}
