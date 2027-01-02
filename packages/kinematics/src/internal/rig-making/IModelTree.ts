import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

/** The links of a model with the joints between them. */
export type IModelTree = AutoMovieGeometryRigReadingOperations.IModelTree & {
  /** Published contact id to site id for this rig. */
  readonly sitesByName?: ReadonlyMap<string, string>;
};
