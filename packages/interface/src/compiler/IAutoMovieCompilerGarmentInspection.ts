import type { IAutoMovieCompilerFinding } from "../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieGarmentSlice } from "../garment/IAutoMovieGarmentSlice";
import type { IAutoMovieGarmentTopology } from "../garment/IAutoMovieGarmentTopology";
import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";

/** Garment topology inspection prepared once for repeated posed measurements. */
export interface IAutoMovieCompilerGarmentInspection {
  /** Prepare a garment topology reader measuring extension, body clearance, drop, rise and fold. */
  prepareGarmentInspection(
    topology: IAutoMovieCompilerGarmentInspection.ITopology,
  ): IAutoMovieResult<IAutoMovieCompilerGarmentInspection.IReader, IAutoMovieCompilerFinding, null>;

  /**
   * Cut the body and its garments in one pose at a height. The contours of two
   * layers cross exactly where one surface passes through the other there.
   */
  sliceGarments(props: IAutoMovieGarmentSlice.IProps): IAutoMovieGarmentSlice;
}

export namespace IAutoMovieCompilerGarmentInspection {
  export type ITopology = Pick<
    IAutoMovieGarmentTopology,
    "flat" | "panels" | "particles" | "indices" | "rims"
  >;

  /** Shapes of the wearer that move together. */
  export interface ISolid {
    /** Their frame to world, metres. */
    readonly pose: IAutoMovieRigidTransform;
    /** The shapes in that frame. */
    readonly shapes: readonly IAutoMoviePhysicalShape[];
  }

  export interface IReader {
    readonly topology: ITopology;
    extension(positions: ArrayLike<number>): number;
    clearance(
      positions: ArrayLike<number>,
      body: readonly IAutoMovieCompilerGarmentInspection.ISolid[],
    ): number;
    drop(positions: ArrayLike<number>, from: string, to: string): number;
    rise(positions: ArrayLike<number>, opening: string): number;
    fold(
      positions: ArrayLike<number>,
      band: { readonly panel: string; readonly height: number; readonly reach: number },
    ): { readonly span: number; readonly area: number };
  }
}
