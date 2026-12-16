import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

/**
 * Structural handoff for a construction reader. Preserve demand order and
 * detached position tuples. Only certified immutable surfaces with deterministic
 * warning-free samples may coalesce repeated reads.
 */
export type IHumanBodyBoundarySampler = (
  publication: Pick<IAutoMovieConstructionRealization.IWithoutSkin, "body" | "surfaces">,
  indices: readonly number[],
  reusable?: ReadonlySet<IAutoMovieSolidSurface>,
) => IAutoMovieResult<AutoMovieVector3Tuple[], IAutoMovieGeometryError, null>;
