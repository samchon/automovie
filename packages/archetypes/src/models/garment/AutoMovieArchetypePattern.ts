import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSectionMeasure,
  IAutoMovieVector2,
} from "@automovie/interface";

import { declareBlocks } from "../../internal/garment-pattern/declareBlocks";

/** Unsewn pattern blocks, drafted in metres with the material to the left. */
export namespace AutoMovieArchetypePattern {
  /**
   * A trapezoid block of one measured arc and its independent design additions,
   * in metres.
   */
  export interface IBlock {
    /** The piece's name in the cut. */
    readonly id: string;

    /** Body arc before ease. */
    readonly waist: number | IAutoMovieGarmentSectionMeasure;

    /** Signed addition to the sewn waist. */
    readonly ease: number;

    /** Width at the lower opening. */
    readonly hem: number;

    /** Height from the hem to the waist. */
    readonly length: number;

    /** Warp direction in the block's own axes, the waist toward `+Y`. */
    readonly grain: IAutoMovieVector2;

    /** Offset from the stitch line to the cut line, the same all round. */
    readonly allowance: number;

    /** Centred retained fold. Omit for a flat waist. */
    readonly dart?: IDart;
  }

  /** A fold centred on the waist, which adds its intake to the cut waist. */
  export interface IDart {
    /** Cloth taken up at the waist. */
    readonly intake: number;

    /** Depth of the apex below the waist. */
    readonly depth: number;
  }

  /**
   * Declare each block from its own measurements.
   *
   * @param blocks The blocks in output order.
   * @returns The pieces, measurements and limits for the cut.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    blocks: readonly IBlock[],
  ): IAutoMovieGarmentDeclaration {
    return declareBlocks(location, blocks);
  }
}
