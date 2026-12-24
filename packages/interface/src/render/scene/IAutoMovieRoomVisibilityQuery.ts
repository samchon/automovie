import type { IAutoMovieBuiltEnvironment } from "../../architecture/IAutoMovieBuiltEnvironment";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRoomVisibilityView } from "./IAutoMovieRoomVisibilityView";

/**
 * Decide which logical spaces a camera cannot possibly see.
 *
 * Cell-and-portal culling, run conservatively. Sight starts in the space the
 * camera occupies and passes from space to space through each opening of a
 * shared boundary, through a connector such as a stair, lift, ramp or skybridge
 * between any two spaces it stops at, and through the exterior where an
 * envelope carries openings. A space is hidden only when no straight line from
 * the camera reaches it that way.
 *
 * Each opening lets through only the lines that meet its void, so a room behind
 * two doors is hidden when no line passes both. An opening without a profile
 * counts as its whole host face. One whose boundary states no face, and every
 * connector, lets every line through.
 *
 * The exterior takes part like a space. From a closed room the windowed rooms
 * of the same building are hidden, while a room across a court is kept when a
 * line leaves one window and enters another.
 *
 * Containment is decided over LEAF spaces. A storey containing a room contains
 * the camera too, and reading that as two candidate cells would make every
 * ordinary building ambiguous; the storeys and building spaces above a visible
 * room are containers, and they are always kept.
 *
 * The cases that hide less are as important as the ones that hide something,
 * and the first three state their reason:
 *
 * - The camera is outside every declared leaf space, so it may see any facade;
 * - The camera lies in more than one leaf space, so which cell it occupies is not
 *   a fact the design settled;
 * - Some leaf space declares no cells, so its extent is unknown. It is kept, with
 *   everything seen through its own openings, and the rest of the building is
 *   still decided. The camera is not called exterior then, because it may stand
 *   inside the one space nobody measured;
 * - An opening counts as open even when a door leaf fills it, because whether
 *   that leaf is shut, and whether light passes it, is not asked here.
 *
 * Only direct sight is decided. A hidden room may still show in a mirror or
 * throw light into a visible one, and the outer side of its walls may be seen.
 */
export interface IAutoMovieRoomVisibilityQuery {
  /** Building whose spaces are being culled. */
  environment: IAutoMovieBuiltEnvironment;
  /** World-space camera position. */
  camera: IAutoMovieVector3;
  /** What the picture shows. Omitted, the camera may turn anywhere. */
  view?: IAutoMovieRoomVisibilityView;
}
