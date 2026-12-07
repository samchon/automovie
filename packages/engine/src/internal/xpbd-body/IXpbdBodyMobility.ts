/** A body's mobility and the world's callback for a change of it. */
export interface IXpbdBodyMobility {
  /** Whether forces and corrections move the body. */
  dynamic: boolean;

  /** The world's callback, called with the body when its mobility changes. */
  changed: (() => void) | undefined;
}
