import type { IAutoMoviePlacedContact } from "./IAutoMoviePlacedContact";

/**
 * A support check: a gap along the support normal and a slip along it.
 *
 * @todo Waits for the engine to derive a contact from two shapes and their
 *   materials. Then the contact's shape and its free directions replace this
 *   type.
 */
export interface IAutoMoviePlacedContactSupportProps
  extends IAutoMoviePlacedContact.IPropsBase {
  /** The support sample and two distances are measured in metres. */
  readonly kind: "support";

  /**
   * Omitted when the declared active contact cannot be observed in the placed
   * scene.
   */
  readonly sample?: IAutoMoviePlacedContact.ISupportSample;

  /** Maximum absolute gap along the support normal, metres. */
  readonly maxGap: number;

  /** Maximum distance from the expected point along the support plane, metres. */
  readonly maxSlip: number;
}
