import type { IAutoMovieInspectionPass } from "../inspection/IAutoMovieInspectionPass";

/**
 * A channel whose pass says itself what its pixels mean, as every pass a
 * subject adds does: the description of the pass and the settings it was drawn
 * with.
 */
export interface IAutoMovieControlRecordDeclared {
  /** Id of the pass. */
  pass: string;

  /** The pass's own words. */
  kind: "declared";

  /** What the picture shows. */
  description: string;

  /** The settings the pass takes, with their units. */
  parameters: readonly IAutoMovieInspectionPass.IParameter[];

  /** The value of each setting the channel was drawn with. */
  values: IAutoMovieInspectionPass.IValues;
}
