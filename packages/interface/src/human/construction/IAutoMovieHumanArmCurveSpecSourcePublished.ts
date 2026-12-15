/** The `kind: "published"` variant of `ISource`. */
export interface IAutoMovieHumanArmCurveSpecSourcePublished {
  /** A published relation or definition. */
  kind: "published";
  /** Publication identifying the measurement or geometric rule. */
  citation: string;
  /** The cited observation needed to reconstruct this datum. */
  detail: string;
}
