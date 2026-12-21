import type { IAutoMovieCompilerFinding } from "../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieGarmentTopology } from "../garment/IAutoMovieGarmentTopology";
import type { IAutoMovieMotionHumanColliders } from "../motion/human/templates/interaction/IAutoMovieMotionHumanColliders";

/** Garment topology inspection prepared once for repeated posed measurements. */
export interface IAutoMovieCompilerGarmentInspection {
  /** Prepare a garment topology reader measuring extension, body clearance, drop, rise and fold. */
  prepareGarmentInspection(
    topology: IAutoMovieCompilerGarmentInspection.ITopology,
  ): IAutoMovieResult<IAutoMovieCompilerGarmentInspection.IReader, IAutoMovieCompilerFinding, null>;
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
