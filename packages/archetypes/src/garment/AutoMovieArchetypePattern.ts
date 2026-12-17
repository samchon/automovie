import type {
  IAutoMovieGarmentPattern,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { garmentPattern } from "../internal/garment-pattern/garmentPattern";
import { garmentQuadratic } from "../internal/garment-pattern/garmentQuadratic";
import { garmentTrapezoid } from "../internal/garment-pattern/garmentTrapezoid";

/** Drafting coordinates are metres. The stitch loop keeps material to its left. */
export namespace AutoMovieArchetypePattern {
  /** A measured arc and its independent design additions, in metres. */
  export interface IBlock {
    readonly id: string;
    /** Body arc before ease. */
    readonly waist: number;
    /** Signed addition to the sewn waist. */
    readonly ease: number;
    /** Width at the lower opening. */
    readonly hem: number;
    readonly length: number;
    readonly grain: IAutoMovieVector2;
    readonly allowance: number;
    /** Centred retained fold. Omit for a flat waist. */
    readonly dart?: IDart;
  }

  export interface IDart {
    readonly intake: number;
    readonly depth: number;
  }

  export interface ILayout {
    readonly pattern: IAutoMovieGarmentPattern;
    /** In input order. */
    readonly cuts: readonly ICut[];
  }

  export interface ICut {
    readonly id: string;
    /** Mitered cut loop with implicit closing edge. */
    readonly points: readonly IAutoMovieVector2[];
    /** Square metres inside the stitch line including folded fabric. */
    readonly grossArea: number;
    /** Square metres inside the cut line. */
    readonly cutArea: number;
    /** Total length taken up by folds in metres. */
    readonly intake: number;
  }

  /** Redraft each block from its own measurements. No existing size is scaled. */
  export function draft(
    blocks: readonly IBlock[],
  ): IAutoMovieResult<ILayout, IAutoMovieGeometryError, null> {
    return garmentTrapezoid(blocks);
  }

  /** Report panel, run and fold errors in input order before cutting. */
  export function validate(
    pattern: IAutoMovieGarmentPattern,
  ): IAutoMovieResult<ILayout, IAutoMovieGeometryError, null> {
    return garmentPattern(pattern);
  }

  /** Sample a quadratic Bézier including both ends. Invalid controls or counts outside 1–4096 yield an empty run, rejected by validate. */
  export function quadratic(
    start: IAutoMovieVector2,
    control: IAutoMovieVector2,
    end: IAutoMovieVector2,
    segments: number,
  ): readonly IAutoMovieVector2[] {
    return garmentQuadratic(start, control, end, segments);
  }
}
