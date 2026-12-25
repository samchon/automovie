import type { AutoMovieArchetypeBollard } from "../../models/architecture/structure/AutoMovieArchetypeBollard";
import type { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import type { AutoMovieArchetypeLampPost } from "../../models/architecture/structure/AutoMovieArchetypeLampPost";
import type { AutoMovieArchetypeSignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import type { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";

/** The five street-fixture families that share the street-fixture draw namespace. */
export type StreetFixtureKind =
  | "trafficCone"
  | "bollard"
  | "hydrant"
  | "lampPost"
  | "signPost";

/** The dimensions across the five street-fixture families. */
export type StreetFixtureDimension =
  | AutoMovieArchetypeTrafficCone.Dimension
  | AutoMovieArchetypeBollard.Dimension
  | AutoMovieArchetypeFireHydrant.Dimension
  | AutoMovieArchetypeLampPost.Dimension
  | AutoMovieArchetypeSignPost.Dimension;
