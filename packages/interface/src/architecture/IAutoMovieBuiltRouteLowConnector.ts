/** A connector lower than the mover. */
export interface IAutoMovieBuiltRouteLowConnector {
  /** Selects a low connector. */
  type: "low-connector";

  /** The connector. */
  connector: string;

  /** Its least clear height in metres. */
  clearHeight: number;
}
