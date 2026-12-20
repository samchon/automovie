import type { IAutoMovieEnvironmentRelationAt } from "./IAutoMovieEnvironmentRelationAt";
import type { IAutoMovieEnvironmentRelationBeside } from "./IAutoMovieEnvironmentRelationBeside";
import type { IAutoMovieEnvironmentRelationFurnishing } from "./IAutoMovieEnvironmentRelationFurnishing";
import type { IAutoMovieEnvironmentRelationNext } from "./IAutoMovieEnvironmentRelationNext";
import type { IAutoMovieEnvironmentRelationOn } from "./IAutoMovieEnvironmentRelationOn";
import type { IAutoMovieEnvironmentRelationWall } from "./IAutoMovieEnvironmentRelationWall";

/**
 * How a piece is placed. Each variant fixes the point, the height and the heading
 * at once, so a place is a product of frames and never a search.
 *
 * The relations are those of Holodeck `362b8ed`
 * (`ai2holodeck/generation/floor_objects.py`, `DFS_Solver_Floor`): an edge, a
 * side of another object, what it faces and the alignment of centres.
 */
export type IAutoMovieEnvironmentRelation =
  | IAutoMovieEnvironmentRelationAt
  | IAutoMovieEnvironmentRelationWall
  | IAutoMovieEnvironmentRelationNext
  | IAutoMovieEnvironmentRelationBeside
  | IAutoMovieEnvironmentRelationFurnishing
  | IAutoMovieEnvironmentRelationOn;
