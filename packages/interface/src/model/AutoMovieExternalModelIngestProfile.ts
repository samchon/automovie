import type { AutoMovieImportedModelProfile } from "./AutoMovieImportedModelProfile";

/**
 * The use that an external model is read for, which decides what is looked for.
 *
 * - `gltf-static-v1`: a mesh to show.
 * - `gltf-humanoid-v1`: also a node bound to a skin, and a joint whose name stands
 *   for the hips.
 * - `gltf-motion-v1`: an animation instead of a mesh.
 * - `vrm-humanoid-v1`: a skinned mesh in a GLB container, with the humanoid that its
 *   VRM metadata declares.
 *
 * What a file lacks for its use is a finding beside the facts that were read. The
 * profiles certify no anatomy or complete glTF validity.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export type AutoMovieExternalModelIngestProfile =
  | AutoMovieImportedModelProfile
  | "gltf-motion-v1";
