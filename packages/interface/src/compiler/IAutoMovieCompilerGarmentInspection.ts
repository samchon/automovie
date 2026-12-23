import type { IAutoMovieCompilerFinding } from "../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieGarmentSlice } from "../garment/IAutoMovieGarmentSlice";
import type { IAutoMovieGarmentTopology } from "../garment/IAutoMovieGarmentTopology";
import type { IAutoMovieMotionHumanColliders } from "../motion/human/templates/interaction/IAutoMovieMotionHumanColliders";

/**
 * Garment topology inspection prepared once for repeated posed measurements.
 *
 * @todo Waits for the engine's one declaration of a model by a registered
 *   generator, and its contacts that begin. Then those replace the human fields
 *   here.
 */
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

  export interface IReader {
    readonly topology: ITopology;
    extension(positions: ArrayLike<number>): number;
    clearance(
      positions: ArrayLike<number>,
      body: readonly Pick<IAutoMovieMotionHumanColliders.IPlaced, "pose" | "shapes">[],
    ): number;
    drop(positions: ArrayLike<number>, from: string, to: string): number;
    rise(positions: ArrayLike<number>, opening: string): number;
    fold(
      positions: ArrayLike<number>,
      band: { readonly panel: string; readonly height: number; readonly reach: number },
    ): { readonly span: number; readonly area: number };
  }
}
