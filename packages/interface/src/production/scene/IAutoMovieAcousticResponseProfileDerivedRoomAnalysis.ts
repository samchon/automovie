/**
 * The `kind: "derived-room-analysis"` variant of
 * `IAutoMovieAcousticResponseProfile`.
 */
export interface IAutoMovieAcousticResponseProfileDerivedRoomAnalysis {
  /** Use the shared bounded room analysis. */
  kind: "derived-room-analysis";

  /** Stable profile identity within the production. */
  id: string;

  /** Closed calculation tier shared with architectural analysis. */
  solver: "sabine-broadband-v1";
}
