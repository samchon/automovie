import type { IAutoMovieConstructionRealization } from "@automovie/interface";

/**
 * JSON-serializable mouth realization LOD overrides carried inside
 * {@link IHumanSkinPreparationSpec} and hydrated to
 * `IHumanMasterLodMouthProfile` before calling `AutoMovieHumanF1.mouthPieces`.
 */
export interface IHumanSkinPreparationMouthLod {
  /** Surface chord tolerance for mouth arch and tongue realization, metres. */
  chord: number;

  /**
   * Override for each tooth cervical merge collar's column count (multiple of 4).
   *
   * @multipleOf 4
   */
  collarColumns?: number;

  /**
   * Override for each tooth cervical merge collar's row count (positive integer).
   *
   * @exclusiveMinimum 0
   */
  collarRows?: number;

  /** Optional per-face mouth chord overrides keyed by construction node name. */
  chords?: Readonly<Record<string, number>>;

  /** Optional per-face mouth display-grid overrides keyed by construction node name. */
  grid?: Readonly<Record<string, IAutoMovieConstructionRealization.IFaceGrid>>;

  /** Display-grid budget applied to every `mouth.tooth.*` face when not listed in `grid`. */
  crownGrid?: IAutoMovieConstructionRealization.IFaceGrid;

  /** Display-grid budget applied to `mouth.gum.upper` and `mouth.gum.lower`. */
  gumGrid?: IAutoMovieConstructionRealization.IFaceGrid;

  /** Display-grid budget applied to `mouth.tongue`. */
  tongueGrid?: IAutoMovieConstructionRealization.IFaceGrid;
}
