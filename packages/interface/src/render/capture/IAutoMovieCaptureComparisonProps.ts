import type { IAutoMovieInspectionDiagnostics } from "../inspection/IAutoMovieInspectionDiagnostics";
import type { IAutoMovieRasterLabelFont } from "../scene/IAutoMovieRasterLabelFont";
import type { IAutoMovieCaptureBudget } from "./IAutoMovieCaptureBudget";
import type { IAutoMovieCaptureCellRecord } from "./IAutoMovieCaptureCellRecord";
import type { IAutoMovieCaptureFolder } from "./IAutoMovieCaptureFolder";

/**
 * Current rows and an already opened reference round for pixel comparison.
 * `AutoMovieRenderCapture.compareRounds` requires the folder's earlier round
 * and pairs rows by `match`. It writes comparison sheets through claimed names.
 * Different or absent backend identities produce side-by-side records instead
 * of numerical pixel differences.
 */
export interface IAutoMovieCaptureComparisonProps {
  /** The capture's folder, opened with the earlier round to compare against. */
  folder: IAutoMovieCaptureFolder.IComparison;

  /** Source revision of the new stills, if available to the caller. */
  revision?: string;

  /** Name of the earlier round. */
  round: string;

  /** This capture's rows, in plan order. */
  rows: readonly IAutoMovieCaptureCellRecord[];

  /** How cells are paired. */
  match: "cell" | "time";

  /** Largest channel difference in bytes counted as unchanged. */
  tolerance: number;

  /**
   * This round's findings and coverage, reduced before the comparison; absent
   * when no drawn cell supplied diagnostics.
   */
  diagnostics?: IAutoMovieInspectionDiagnostics.IAudit;

  /** The reader the comparison sheets are laid out for. */
  budget: IAutoMovieCaptureBudget;

  /** This capture's still raster in pixels, which sizes the sheet cells. */
  raster: IAutoMovieCaptureComparisonProps.IRaster;

  /** The font of the captions. Absent, the built-in set of ASCII letters. */
  labelFont?: IAutoMovieRasterLabelFont;
}

/** Raster size of a capture comparison. */
export namespace IAutoMovieCaptureComparisonProps {
  /** Pixel size of this capture's stills, which sizes the comparison cells. */
  export interface IRaster {
    /** Current still width in pixels used to plan comparison cells. */
    width: number;

    /** Current still height in pixels used to plan comparison cells. */
    height: number;
  }
}
