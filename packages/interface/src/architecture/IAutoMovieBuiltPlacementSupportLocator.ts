import type { IAutoMovieBuiltPlacementBodyLocator } from "./IAutoMovieBuiltPlacementBodyLocator";
import type { IAutoMovieBuiltPlacementSupportLocatorSurface } from "./IAutoMovieBuiltPlacementSupportLocatorSurface";

/**
 * A named target against which a building body's support can be checked.
 *
 * A body support uses its box top, or for a multi-part element the top nearest
 * the subject's underside among parts with positive XZ overlap. Without such a
 * part it uses the first part and still runs boundary-inclusive support probes;
 * absence of positive-area overlap alone does not force not-over-support for
 * degenerate or edge-contact cases. A surface resolves by
 * `surfaces[].surface.id` to footprint and height rule, or is unresolved when
 * missing or lacking a convex footprint piece.
 *
 * @todo Waits for the engine to decide support and overlap of any two placed
 *   bodies from their shapes and loads. Then that query replaces this type.
 */
export type IAutoMovieBuiltPlacementSupportLocator =
  | IAutoMovieBuiltPlacementBodyLocator
  | IAutoMovieBuiltPlacementSupportLocatorSurface;
