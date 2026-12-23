/** States which files of a layer another layer or the code must cite. */
export interface IAutoMovieEvidenceCitation {
  /** Name of the cited layer. */
  layer: string;

  /**
   * Patterns inside the cited layer's folder that owe no citation, such as
   * `world/**` when world rules become no entity.
   */
  except?: string[];

  /**
   * Whether whole files or their H2 sections are cited. Defaults to `"h2"`,
   * so each section needs a citation. Citing the file covers all of them.
   */
  units?: "file" | "h2";

  /**
   * Whether `@evidenceExclude` with a reason may stand in for a citation.
   * Defaults to true. While true, a cited layer that holds no file yet is left
   * out of the check. Set false when nothing of the cited layer may be dropped.
   */
  exclusion?: boolean;

  /**
   * Whether each citing unit cites exactly one unit and each unit is cited
   * once, as when one screenplay file realizes one script scene. Defaults to
   * false.
   */
  single?: boolean;
}
