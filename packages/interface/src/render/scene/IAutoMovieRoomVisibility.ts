/**
 * A conservative cell-and-portal culling hint over a building's logical spaces.
 *
 * A space is hidden only when no straight line from the camera reaches it
 * through the openings, connectors and exterior routes the design declares.
 * Everything else stays drawn. An exterior or ambiguous camera position hides
 * nothing, and a space of unstated extent is never hidden.
 */
export interface IAutoMovieRoomVisibility {
  /** Hint format. */
  version: 1;

  /**
   * Unique containing leaf-space id, or null when no known leaf contains the
   * camera or several do; parent containers do not create ambiguity.
   */
  camera: string | null;

  /**
   * Interior means exactly one known leaf contains the camera; exterior means
   * none does and every leaf states a volume. Ambiguous means overlapping
   * containing leaves or no containing leaf with an unknown leaf extent
   * elsewhere.
   */
  cameraPlacement: "interior" | "exterior" | "ambiguous";

  /**
   * Space ids proved unseen from the camera, ascending.
   *
   * Empty when the camera does not resolve to one leaf. A leaf without cells or
   * a shell is never listed. This checks presence of a volume spelling, not its
   * closure or positive volume.
   */
  hidden: string[];

  /** Space ids that must be drawn, ascending. Always the complement of `hidden`. */
  visible: string[];

  /**
   * Why nothing, or less, could be hidden, or `null` when the proof was
   * complete.
   *
   * A hint that hides nothing and says nothing is indistinguishable from a hint
   * that proved everything visible, and those are different facts.
   */
  inconclusive: string | null;
}
