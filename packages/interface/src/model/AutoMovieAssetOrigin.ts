/**
 * Where a model's geometry came from: assembled by automovie or imported by the
 * user.
 *
 * `generated` comes from an authored recipe, including parametric primitives
 * and deterministic mesh generation. `imported` comes from admitted
 * user-supplied glTF, GLB or VRM bytes; its proxy and rig mapping are admitted
 * separately. No FBX path exists. Origin is independent of whether a part
 * carries triangles.
 */
export type AutoMovieAssetOrigin =
  /** Geometry assembled by automovie's generation phase. */
  | "generated"

  /** User-supplied appearance from the supported glTF, GLB or VRM ingress. */
  | "imported";
