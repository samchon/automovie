import type { IAutoMoviePlacedContact } from "./IAutoMoviePlacedContact";

/**
 * A grip check: a distance limit and a shortest rotation angle limit.
 *
 * @todo Waits for the engine to derive a contact from two shapes and their
 *   materials. Then the contact's shape and its free directions replace this
 *   type.
 */
export interface IAutoMoviePlacedContactGripProps
  extends IAutoMoviePlacedContact.IPropsBase {
  /**
   * The grip sample uses a distance limit and a shortest rotation angle
   * limit.
   */
  readonly kind: "grip";

  /**
   * Omitted when the declared active grip cannot be observed in the placed
   * scene.
   */
  readonly sample?: IAutoMoviePlacedContact.IGripSample;

  /** Maximum position separation in the hand's frame, metres. */
  readonly maxDistance: number;

  /** Maximum orientation separation, radians in [0, π]. */
  readonly maxAngle: number;
}
