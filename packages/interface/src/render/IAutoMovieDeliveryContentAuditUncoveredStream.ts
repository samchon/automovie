/** The stream exists, but its coverage could not be established. */
export interface IAutoMovieDeliveryContentAuditUncoveredStream {
  /** The stream gave no complete evidence. */
  success: false;

  /** Discriminator: coverage not established. */
  type: "uncovered";

  /** Why coverage could not be established. */
  reason: string;
}
