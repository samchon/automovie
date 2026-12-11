/**
 * One stage of a realistic Human skin preparation, in the order it runs.
 *
 * - `skeleton`: derive joints, axes and rest bones from the segment frames.
 * - `coordinates`: normalize each vertex's station per surface owner.
 * - `weights`: evaluate the shape-invariant weights at every vertex.
 * - `weld`: share weights across seam copies.
 * - `smoothing`: diffuse weights over the mesh graph.
 * - `normals`: area-weighted vertex normals of the rest skin.
 * - `bodyWeights`: share smoothed joint weights among the body helpers.
 * - `faceBinding`: bind MakeHuman's HM08 face to the skin and carry its
 *   `head` and `jaw` weights onto the face.
 * - `lining`: fill the mouth's lining between the fornices harmonically.
 * - `physical`: physical vertex sources of the seam groups.
 * - `correctives`: joint-driven corrective targets.
 * - `faceUnits`: MakeHuman's face targets carried from HM08, and the jaw
 *   channels' joint motions and targets.
 * - `eyes`: eye globe parts.
 * - `mouth`: teeth, gum and tongue parts and the lining's vertex colours.
 * - `contact`: implicit skinning's region fields, the single-joint contacts
 *   baked as driven targets and the multi-joint contacts left to the pose.
 * - `model`: assemble the consumer model.
 */
export type AutoMovieHumanSkinPreparationStageName =
  | "skeleton"
  | "coordinates"
  | "weights"
  | "weld"
  | "smoothing"
  | "normals"
  | "bodyWeights"
  | "faceBinding"
  | "lining"
  | "physical"
  | "correctives"
  | "faceUnits"
  | "eyes"
  | "mouth"
  | "contact"
  | "model";
