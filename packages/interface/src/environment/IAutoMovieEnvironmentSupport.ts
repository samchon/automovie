import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieAcousticMaterial } from "../material/AutoMovieAcousticMaterial";
import type { AutoMovieModelMaterial } from "../model/declaration/AutoMovieModelMaterial";
import type { AutoMovieSurfaceKind } from "../scene/AutoMovieSurfaceKind";

/** Bounded supporting face. OSM2World AttachmentConnector.java:86–105. */
export interface IAutoMovieEnvironmentSupport {
  /** Stable surface id in the containing space. */
  readonly surfaceId: string;

  /** Compiled layer for exact ground reads. */
  readonly spaceId: string;

  /** Entry carrying the support at rest. */
  readonly entryId: string;

  /** A bearing face can support a prop without admitting a walk. */
  readonly kind: AutoMovieSurfaceKind | "seat" | "shelf" | "wall" | "ceiling";

  /** Ordered world boundary in metres. Query the rule for interior relief. */
  readonly boundary: readonly IAutoMovieVector3[];

  /** Disjoint inner rings in world metres. The rims belong to the face. */
  readonly holes: readonly (readonly IAutoMovieVector3[])[];

  /** Null leaves the physical material unknown. */
  readonly material: AutoMovieModelMaterial | null;
  /** Explicit acoustic finish takes precedence over a known material mapping. */
  readonly acoustic: AutoMovieAcousticMaterial | null;
  /** First eligible departure in film seconds, null if unrestricted. */
  readonly availableStart: number | null;
}
