/**
 * The COCO-18 keypoints and hands of {@link IAutoMovieControlRecordPoseCoco18},
 * drawn identically, plus the whole-body keypoints a figure's landmark binding
 * places on its posed skin.
 *
 * Feet follow Wan2.2-Animate's `human_visualization.py`: each foot's big-toe
 * and small-toe pixels are averaged into one toe keypoint joined to the ankle,
 * the left limb in `[255, 0, 85]` and its keypoint in `[200, 200, 0]`, the
 * right limb in `[200, 200, 0]` and its keypoint in `[100, 100, 0]`. Heels are
 * not drawn. Face points follow DWPose's `draw_facepose`: filled white circles
 * of radius 3 px, after the hands, each only while its surface faces the camera
 * and nothing drawn hides it. A figure without a binding draws exactly what
 * `coco18` draws.
 */
export interface IAutoMovieControlRecordPoseWholeBody {
  /** The pass. */
  pass: "pose";

  /** COCO-WholeBody keypoints. */
  kind: "coco-wholebody";

  /** Whether the nose, eyes and ears of COCO-18 are drawn. */
  face: boolean;

  /** Whether the 21-point hands are drawn. */
  hands: boolean;

  /** Whether the bound face points are drawn. */
  landmarks: boolean;

  /** Whether the bound toe keypoints are drawn. */
  feet: boolean;
}
