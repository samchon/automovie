import type { AutoMovieGeometryConstruction } from "@automovie/geometry";
import type { IAutoMovieConstructionRealization } from "@automovie/interface";

/**
 * Optional realization-density overrides for dental arches and tongue pieces.
 *
 * Keeps the analytic crown, gingiva and tongue lofts unchanged while letting a
 * runtime LOD profile bound the display grid and cervical collar columns.
 */
export interface IHumanMouthPreparationOptions {
  /**
   * Override for each tooth cervical merge collar's column count (multiple of 4).
   *
   * @multipleOf 4
   */
  readonly collarColumns?: number;

  /**
   * Override for each tooth cervical merge collar's row count (positive integer).
   *
   * @exclusiveMinimum 0
   */
  readonly collarRows?: number;

  /** Optional per-face chord overrides forwarded to `AutoMovieGeometryConstruction.realize`. */
  readonly chords?: ReadonlyMap<string, number>;

  /** Optional per-face display-grid overrides forwarded to `AutoMovieGeometryConstruction.realize`. */
  readonly grid?: ReadonlyMap<string, IAutoMovieConstructionRealization.IFaceGrid>;

  /** Display-grid budget applied to every `mouth.tooth.*` face when not explicitly listed in `grid`. */
  readonly crownGrid?: IAutoMovieConstructionRealization.IFaceGrid;

  /** Display-grid budget applied to `mouth.gum.upper` and `mouth.gum.lower`. */
  readonly gumGrid?: IAutoMovieConstructionRealization.IFaceGrid;

  /** Display-grid budget applied to `mouth.tongue`. */
  readonly tongueGrid?: IAutoMovieConstructionRealization.IFaceGrid;

  /**
   * Optional opt-in core realization profiling sink invoked once per realized
   * oral unit (`mouth.arch.upper`, `mouth.arch.lower`, `mouth.tongue`). Absent,
   * no realization profiler is created.
   */
  readonly onRealizeProfile?: (
    name: string,
    profile: AutoMovieGeometryConstruction.IRealizationProfile,
  ) => void;
}
