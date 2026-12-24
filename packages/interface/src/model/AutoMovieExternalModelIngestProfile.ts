import type { AutoMovieImportedModelProfile } from "./AutoMovieImportedModelProfile";

/**
 * Fixed normalization profiles the builder may select for an external model.
 *
 * - `gltf-static-v1`: structure and resources of a model with at least one
 * mesh. - `gltf-humanoid-v1`: also a skin, a joint named to map to `hips`, and
 * count-matched `JOINTS_0`/`WEIGHTS_0` with nonnegative components and a
 * positive total per vertex. - `gltf-motion-v1`: at least one animation instead
 * of a mesh. - `vrm-humanoid-v1`: a GLB or VRM container whose VRM metadata
 * declares `hips`, with the same skin coverage.
 *
 * Weight normalization, duplicate influences and joint-set completeness are not
 * proved; the profiles certify no anatomy or complete glTF validity.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export type AutoMovieExternalModelIngestProfile =
  | AutoMovieImportedModelProfile
  | "gltf-motion-v1";
