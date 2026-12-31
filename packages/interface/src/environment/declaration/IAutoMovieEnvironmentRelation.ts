import type { IAutoMovieEnvironmentRelationAt } from "./IAutoMovieEnvironmentRelationAt";
import type { IAutoMovieEnvironmentRelationBeside } from "./IAutoMovieEnvironmentRelationBeside";
import type { IAutoMovieEnvironmentRelationNext } from "./IAutoMovieEnvironmentRelationNext";
import type { IAutoMovieEnvironmentRelationOn } from "./IAutoMovieEnvironmentRelationOn";
import type { IAutoMovieEnvironmentRelationOutline } from "./IAutoMovieEnvironmentRelationOutline";
import type { IAutoMovieEnvironmentRelationWall } from "./IAutoMovieEnvironmentRelationWall";

/**
 * How a piece is placed. Each variant fixes the point, the height and the heading
 * at once, so a place is a product of frames and never a search.
 *
 * Relations express an edge, a side of another object, what it faces and the
 * alignment of centres.
 */
export type IAutoMovieEnvironmentRelation =
  | IAutoMovieEnvironmentRelationAt
  | IAutoMovieEnvironmentRelationWall
  | IAutoMovieEnvironmentRelationNext
  | IAutoMovieEnvironmentRelationBeside
  | IAutoMovieEnvironmentRelationOn
  | IAutoMovieEnvironmentRelationOutline;
