/**
 * One way of holding the trunk over the four supports.
 */
export interface IShape {
  /**
   * The whole body's pitch, degrees: negative tips it onto its back.
   */
  pitch: number;

  /**
   * The trunk's whole extension, degrees, shared among its bones by their room.
   */
  arch: number;

  /**
   * The neck's flexion, degrees: positive looks toward the feet, negative hangs
   * the head back.
   */
  neck: number;
}
