/**
 * One stage of a realistic Human skin preparation, in the order it runs.
 *
 * - `skeleton`: derive joints, axes and rest bones from the segment frames.
 * - `coordinates`: normalize each vertex's station per surface owner.
 * - `weights`: join seam copies and bind the skull's own surfaces to the head.
 * - `normals`: area-weighted vertex normals of the rest skin.
 * - `bodyTransfer`: register the template and transfer the body weights,
 *   filling unmatched regions from their trusted boundaries.
 * - `bodyWeights`: pack the transferred weights into eight slots per vertex.
 * - `bodyCorrectives`: bind the template's corrective network to the skin.
 * - `eyes`: eye globe parts.
 * - `faceBinding`: bind MakeHuman's HM08 face to the skin and carry its
 *   `head` and `jaw` weights onto the face.
 * - `lining`: fill the mouth's lining between the fornices harmonically.
 * - `physical`: physical vertex sources of the seam groups.
 * - `faceUnits`: MakeHuman's face targets carried from HM08, and the jaw
 *   channels' joint motions and targets.
 * - `mouth`: teeth, gum and tongue parts and the lining's vertex colours.
 * - `contact`: implicit skinning's region fields, the single-joint contacts
 *   baked as driven targets and the multi-joint contacts left to the pose.
 * - `bodyStrain`: measure one screening radius per joint on the driven body.
 * - `model`: assemble the model, bind its readers and fit tongue contacts
 *   to the moving mouth lining.
 */
export type AutoMovieHumanSkinPreparationStageName =
  | "skeleton"
  | "coordinates"
  | "weights"
  | "normals"
  | "bodyTransfer"
  | "bodyWeights"
  | "bodyCorrectives"
  | "eyes"
  | "faceBinding"
  | "lining"
  | "physical"
  | "faceUnits"
  | "mouth"
  | "contact"
  | "bodyStrain"
  | "model";
