/**
 * The default archive dtype of each tensorized field, keyed as the field
 * appears in the stored skin document. Physical vertices use -1 for null.
 * Float fields are quantized once at preparation time, so the archive stores
 * the in-memory representation losslessly and a decode restores it bit for
 * bit:
 *
 * - `F32`: positions, uvs, relief weights, morph position deltas in whole
 *   steps of `2^-20` m, and fallback floats outside a narrower range. Single
 *   precision rounds a metre-scale coordinate to about 60 nm, far below any
 *   contact clearance.
 * - `U16`/`I16`/`U8`: largest-remainder normalized `U16` skin weights,
 *   octahedral `I16` unit normals, `I16` morph normal deltas in `[-2, 2]`,
 *   dense or sparse `U8` normalized RGB colours, `U8` bone indices when the
 *   palette fits 256 entries, and `U16` indices when a mesh fits 65,536
 *   vertices.
 * - `U8`: the length of each vertex's row of influences, which vertices the
 *   corrective network moves and how many template vertices each follows.
 * - `U16`: those template vertices and their shares.
 * - `U32`/`I8`/`I32`: wide triangle and sparse-target indices, the rows of
 *   reflected vertices, contact region ids and physical source ids.
 * - `F64`: the material-coordinate chart, the tongue's screening radii and
 *   the HRBF contact fields, whose fitted weights evaluate distances at
 *   micrometre clearances where single precision would be visible.
 */
export function skinTensorType(
  key: string,
): "F64" | "F32" | "I32" | "U32" | "U16" | "I16" | "U8" | "I8" | null {
  switch (key) {
    case "indices":
      return "U32";
    case "boneIndices":
      return "U16";
    case "rowLengths":
    case "movedBits":
    case "followedLengths":
      return "U8";
    case "followedVertices":
    case "followedShares":
      return "U16";
    case "reflectedRows":
      return "U32";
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
