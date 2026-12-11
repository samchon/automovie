/**
 * One stage of a realistic Human skin preparation, in the order it runs.
 *
 * - `skeleton`: derive joints, axes and rest bones from the segment frames.
 * - `coordinates`: normalize each vertex's station per surface owner.
 * - `weights`: evaluate the shape-invariant weights at every vertex.
 * - `weld`: share weights across seam copies and group physical vertices.
 * - `lining`: fill the mouth's lining between the fornices harmonically.
 * - `smoothing`: diffuse weights over the mesh graph.
 * - `normals`: area-weighted vertex normals of the rest skin.
 * - `correctives`: joint-driven corrective targets.
 * - `faceUnits`: MakeHuman's face targets carried from HM08 (#5089).
 * - `physical`: physical vertex sources of the seam groups.
 * - `grids`: per-owner weight grids for material-coordinate lookups.
 * - `eyes`: eye globe parts.
 * - `mouth`: teeth, gum and tongue parts and the lining's vertex colours.
 * - `model`: assemble the consumer model.
 */
export type AutoMovieHumanSkinPreparationStageName =
  | "skeleton"
  | "coordinates"
  | "weights"
  | "weld"
  | "lining"
  | "smoothing"
  | "normals"
  | "correctives"
  | "faceUnits"
  | "physical"
  | "grids"
  | "eyes"
  | "mouth"
  | "model";
