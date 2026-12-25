import type { AutoMovieArchetypeCrosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import type { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import type { AutoMovieArchetypeJerseyBarrier } from "../../models/architecture/structure/AutoMovieArchetypeJerseyBarrier";
import type { AutoMovieArchetypeRopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import type { AutoMovieArchetypeSandbag } from "../../models/architecture/structure/AutoMovieArchetypeSandbag";

/** The five obstacle families that share the obstacle draw namespace. */
export type ObstacleKind =
  | "crosstie"
  | "sandbag"
  | "jerseyBarrier"
  | "crowdBarrier"
  | "ropeAndPosts";

/** The dimensions across the five obstacle families. */
export type ObstacleDimension =
  | AutoMovieArchetypeCrosstie.Dimension
  | AutoMovieArchetypeSandbag.Dimension
  | AutoMovieArchetypeJerseyBarrier.Dimension
  | AutoMovieArchetypeCrowdBarrier.Dimension
  | AutoMovieArchetypeRopeStanchions.Dimension
  | "lowerRun";
