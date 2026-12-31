import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { buildPatchNetwork } from "../../internal/patch-network/buildPatchNetwork";

/** Join surface patches on shared curves, in metres. */
export namespace AutoMovieGeometryPatchNetwork {
  /** A corner or a sample of a curve or the interior, with one weight per joint. */
  export interface IPoint {
    readonly position: Readonly<AutoMovieVector3Tuple>;
    readonly weights: readonly number[];
  }

  /** A Bézier side. The first and last controls index the network's corners. */
  export interface ICurve {
    readonly from: number;
    readonly to: number;
    readonly controls?: readonly IPoint[];
    readonly count: number;
    /** Allow one more interval to close odd boundaries. */
    readonly free?: boolean;
  }

  /** A directed use of a sampled curve. */
  export interface ISide {
    readonly curve: number;
    readonly reverse?: boolean;
  }

  /**
   * Resize the connected path along these sides about its centre to a length,
   * including its last edge. Other sides keep their controls and follow the
   * corners they share with the path.
   */
  export interface IHold {
    readonly path: readonly ISide[];
    readonly metres: number;
  }

  /** Each patch is a cyclic list of three or more sides. */
  export interface IInput {
    readonly corners: readonly IPoint[];
    readonly curves: readonly ICurve[];
    readonly patches: readonly (readonly ISide[])[];
    readonly levels?: number;
    readonly holds?: readonly IHold[];
  }

  /** One vertex table shared by all patches, including after refinement. */
  export interface IMesh {
    readonly vertices: readonly (IPoint & { readonly kind: "corner" | "curve" | "interior" })[];
    readonly faces: readonly (readonly number[])[];
    readonly curves: readonly (readonly number[])[];
    /** Curve indices whose initial count was increased by one. */
    readonly raised: readonly number[];
  }

  /**
   * Sample the border once and fill each disk, then refine all patches together.
   * Returns the adjusted counts and mesh, or a finding for invalid topology,
   * a singular interior or a length that could not be held within 1e-9 m.
   */
  export function build(
    input: IInput,
  ): IAutoMovieResult<IMesh, IAutoMovieGeometryError, null> {
    return buildPatchNetwork(input);
  }
}
