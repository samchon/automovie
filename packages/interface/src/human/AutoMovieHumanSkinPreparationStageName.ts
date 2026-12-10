/**
 * One stage of a realistic Human skin preparation, in the order it runs.
 *
 * - `skeleton`: derive joints, axes and rest bones from the segment frames.
 * - `coordinates`: normalize each vertex's station per surface owner.
 * - `weights`: evaluate the shape-invariant weights at every vertex.
 * - `weld`: share weights across seam copies and group physical vertices.
 * - `smoothing`: diffuse weights over the mesh graph.
 * - `normals`: area-weighted vertex normals of the rest skin.
 * - `correctives`: joint-driven corrective targets.
 * - `physical`: physical vertex sources of the seam groups.
 * - `grids`: per-owner weight grids for material-coordinate lookups.
 * - `eyes`: eye globe parts.
 * - `model`: assemble the consumer model.
 */
export type AutoMovieHumanSkinPreparationStageName =
  | "skeleton"
  | "coordinates"
  | "weights"
  | "weld"
  | "smoothing"
  | "normals"
  | "correctives"
  | "physical"
  | "grids"
  | "eyes"
  | "model";
