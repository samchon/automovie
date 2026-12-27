/**
 * Extensions outside materials that a drawn file may require. Each is read, or told
 * at the mesh, buffer or texture that needs it.
 */
export const GLTF_READ_EXTENSIONS: ReadonlySet<string> = new Set([
  "EXT_meshopt_compression",
  "EXT_texture_avif",
  "EXT_texture_webp",
  "KHR_draco_mesh_compression",
  "KHR_mesh_quantization",
  "KHR_meshopt_compression",
  "KHR_texture_basisu",
  "KHR_texture_transform",
  "MSFT_texture_dds",
  "VRM",
  "VRMC_vrm",
]);
