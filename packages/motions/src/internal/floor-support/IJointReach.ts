/**
 * A profile joint's furthest carried collider.
 */
export interface IJointReach {
  /**
   * The child bone's declared profile identity.
   */
  bone: string;

  /**
   * The maximum carried distance from the joint, metres.
   */
  reach: number;
}
