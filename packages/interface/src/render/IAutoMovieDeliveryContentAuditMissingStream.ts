/** The file has no stream of the medium. */
export interface IAutoMovieDeliveryContentAuditMissingStream {
  /** The stream gave no evidence. */
  success: false;

  /** Discriminator: no such stream. */
  type: "missing";
}
