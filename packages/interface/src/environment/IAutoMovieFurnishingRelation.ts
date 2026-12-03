import type { IAutoMovieFurnishingRelationAt } from "./IAutoMovieFurnishingRelationAt";
import type { IAutoMovieFurnishingRelationFacing } from "./IAutoMovieFurnishingRelationFacing";
import type { IAutoMovieFurnishingRelationWall } from "./IAutoMovieFurnishingRelationWall";

/**
 * How a furnished piece is placed in its room: against a wall, facing an
 * earlier piece, or at an absolute position.
 *
 * Relations resolve in the room frame of `IAutoMovieFurnishingLayout`: origin
 * at the floor centre, Y up, metres. A piece's front is its local +Z face, and
 * a heading is a turn about +Y that maps local +Z to `(sin h, 0, cos h)`. Every
 * distance is measured between faces of the pieces' rest boxes after their
 * turn, so a reseeded model that changes size moves the pieces placed after it.
 * A relation names only an earlier piece of the same room, so pieces resolve in
 * record order without cycles. The furnishing producer refuses a missing, later
 * or misplaced reference with the role.
 */
export type IAutoMovieFurnishingRelation =
  | IAutoMovieFurnishingRelationWall
  | IAutoMovieFurnishingRelationFacing
  | IAutoMovieFurnishingRelationAt;
