/**
 * The archive dtype of each tensorized field, keyed as the field appears in
 * the stored skin document. Physical vertices use -1 for null. Float fields
 * are quantized once at preparation time, so the archive stores the in-memory
 * representation losslessly and a decode views it without conversion:
 *
 * - `F32`: positions, normals, uvs, colors, relief weights, skin weights and
 *   morph deltas. Single precision rounds a metre-scale coordinate to about
 *   60 nm, far below any contact clearance the baked targets already carry.
 * - `U32`/`U16`/`I8`/`I32`: triangle and sparse-target indices, palette bone
 *   indices, contact region ids and physical source ids.
 * - `F64`: the material-coordinate chart, the tongue's screening radii and
 *   the HRBF contact fields, whose fitted weights evaluate distances at
 *   micrometre clearances where single precision would be visible.
 */
export function skinTensorType(
  key: string,
): "F64" | "F32" | "I32" | "U32" | "U16" | "I8" | null {
  switch (key) {
    case "indices":
      return "U32";
    case "boneIndices":
      return "U16";
    case "vertexRegions":
      return "I8";
    case "vertices":
      return "I32";
    case "positions":
    case "normals":
    case "uvs":
    case "colors":
    case "reliefWeights":
    case "weights":
      return "F32";
    case "coordinates":
    case "centres":
    case "radii":
    case "alphas":
    case "betas":
    case "bounds":
      return "F64";
    default:
      return null;
  }
}
