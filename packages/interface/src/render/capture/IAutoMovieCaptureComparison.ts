import type { IAutoMovieCaptureFindingDiff } from "../inspection/IAutoMovieCaptureFindingDiff";
import type { IAutoMovieInspectionDiagnostics } from "../inspection/IAutoMovieInspectionDiagnostics";
import type { IAutoMovieCaptureCellComparison } from "./IAutoMovieCaptureCellComparison";
import type { IAutoMovieCaptureCellRecord } from "./IAutoMovieCaptureCellRecord";

/**
 * How one capture compared against an earlier round, cell by cell and finding
 * by finding, as `AutoMovieRenderCapture.compareRounds` writes it to
 * `comparison.json` and the record keeps it.
 *
 * `.agents/skills/visual-debugging/comparison.md` pairs two cells only when
 * everything but the compared thing agrees, and reports each cell without a
 * comparable counterpart as unmatched with its cause. A pair is measured pixel
 * by pixel only when both stills name the same backend; otherwise it is laid
 * side by side and the mode says so.
 */
export interface IAutoMovieCaptureComparison {
  /** Revisions and source evidence, independently of the pixel verdict. */
  readonly inspection: IAutoMovieCaptureComparison.IInspection;

  /** Name of the earlier round. */
  round: string;

  /**
   * `cell` pairs by selection, second, view and pass with the resolved camera;
   * `time` pairs by second, pass and selection. A unique pair may have
   * different views, as with an encoded file and its source. Where a key
   * repeats, only unique equal views pair.
   */
  match: "cell" | "time";

  /** Largest channel difference in bytes counted as unchanged. */
  tolerance: number;

  /**
   * One entry per cell of either capture, in this capture's order, then the
   * earlier round's cells this one lacks.
   */
  entries: IAutoMovieCaptureCellComparison[];

  /**
   * File names of the comparison sheets, each entry three consecutive cells:
   * the earlier still, this capture's still and their difference.
   */
  sheets: string[];

  /**
   * This round's inspection findings against the earlier round's, with the
   * round outcome its errors decide. Pixel defects only the stills show stay
   * with the cell entries and a person.
   */
  findings: IAutoMovieCaptureFindingDiff;
}

/** Source comparisons and a selected part's retained evidence. */
export namespace IAutoMovieCaptureComparison {
  /** One summary per comparison entry, in exactly the same order. */
  export interface IInspection {
    /** Earlier source revision, or null when unrecorded. */
    readonly earlier: string | null;

    /** Current source revision, or null when unrecorded. */
    readonly current: string | null;

    /** Cell names and the original pixel measurements stay in entries. */
    readonly cells: readonly ICell[];
  }

  /** Independent outcomes prevent an equal image from certifying a model. */
  export interface ICell {
    /** Pixel comparison outcome under the original camera and backend policy. */
    readonly pixels:
      | "missing"
      | "ambiguous"
      | "failed"
      | "camera"
      | "raster"
      | "backend"
      | "unknown-backend"
      | "unchanged"
      | "changed";

    /** Earlier pose identity when supplied by the inspection. */
    readonly earlierPose: string | null;

    /** Current pose identity when supplied by the inspection. */
    readonly currentPose: string | null;

    /** Lighting input comparison independent of geometry and pixel changes. */
    readonly lighting: "unknown" | "changed" | "unchanged";

    /**
     * Comparison of observed pose and part inputs only. Different inspection
     * scopes cannot establish path identity. Partial records can still show
     * changes to known inputs. No result certifies unobserved inputs.
     */
    readonly model: "missing" | "different-scope" | "partial" | "changed" | "unchanged";

    /** Only differences and incomplete part evidence, ordered by exact path. */
    readonly parts: readonly IChange[];
  }

  /** A part with a changed input or incomplete evidence. */
  export interface IChange {
    /** Stable path within the common inspection scope. */
    readonly path: string;

    /** Side lacking this path, or null if present in both. */
    readonly missing: "earlier" | "current" | null;

    /** Named inputs known to differ, ordered by name. */
    readonly changed: readonly string[];

    /** Names missing or unknown on either side. Empty for a wholly missing part. */
    readonly unknown: readonly string[];
  }

  /** One side of a selected cell, read on demand from its original record. */
  export interface IDetail {
    /** Source revision, if known. */
    readonly revision: string | null;

    /** The original drawn cell with its pose, selection, clock and still. */
    readonly row: IAutoMovieCaptureCellRecord & IAutoMovieCaptureCellRecord.IDrawn;

    /** Selected part's exact inputs, or null if the producer omitted them. */
    readonly part: IAutoMovieInspectionDiagnostics.IPart | null;

    /**
     * Same-scope episodes covering the cell that name the part. First and
     * worst witnesses retain their own times. Null means no audit or scope.
     */
    readonly episodes: readonly IAutoMovieInspectionDiagnostics.IEpisode[] | null;

    /** Same-scope obligations naming this part at this sample, when available. */
    readonly coverage: readonly IAutoMovieInspectionDiagnostics.ICoverageRange[] | null;
  }
}
