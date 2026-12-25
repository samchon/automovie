import type { AutoMovieArchetypeBathtub } from "../../models/architecture/interior/AutoMovieArchetypeBathtub";
import type { AutoMovieArchetypeKitchenSink } from "../../models/architecture/interior/AutoMovieArchetypeKitchenSink";
import type { AutoMovieArchetypeShower } from "../../models/architecture/interior/AutoMovieArchetypeShower";
import type { AutoMovieArchetypeToilet } from "../../models/architecture/interior/AutoMovieArchetypeToilet";
import type { AutoMovieArchetypeWashbasin } from "../../models/architecture/interior/AutoMovieArchetypeWashbasin";

/** The five plumbing-fixture families that share the sanitary draw namespace. */
export type SanitaryKind =
  | "washbasin"
  | "kitchenSink"
  | "toilet"
  | "bathtub"
  | "shower";

/** The dimensions across the five plumbing-fixture families. */
export type SanitaryDimension =
  | AutoMovieArchetypeWashbasin.Dimension
  | AutoMovieArchetypeKitchenSink.Dimension
  | AutoMovieArchetypeToilet.Dimension
  | AutoMovieArchetypeBathtub.Dimension
  | AutoMovieArchetypeShower.Dimension
  | "deck";

/** The color slots across the five plumbing-fixture families. */
export type SanitaryColored =
  | "body"
  | "bowl"
  | "worktop"
  | "cabinet"
  | "fittings"
  | "lever"
  | "ring"
  | "lid"
  | "flush"
  | "seat";
