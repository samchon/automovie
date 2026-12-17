/**
 * Injectable parameters controlling resting glenohumeral abduction clearance
 * between the hanging upper limb and the ipsilateral trunk and thigh skins.
 *
 * Mathematical and anatomical basis:
 * - In Neutral-0 (ISB humerus frame aligned with thorax), a plumb arm intersects
 *   the hip. Minimum clearance abduction rotates the humerus about thorax +X
 *   (abduction) by `theta = arcsin(min(1, max_i (z_body + m_arm + clearanceGapMm) / depth))`
 *   over spatially binned depth-by-AP slices below the elbow (`Derived` rigid
 *   pendulum clearance).
 *
 * Provisional status: `clearanceGapMm`, `depthBinMm`, and `forwardBinMm` are
 * numerical clearance/discretization parameters (`ESTIMATE`); coupled scapular
 * upward rotation and soft-tissue thigh contact (Yoshida et al.) are not yet
 * modeled.
 */
export interface IHumanNeutralShoulderParams {
  /**
   * Bin width along inferior depth below the glenohumeral joint, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly depthBinMm: number;
  /**
   * Bin width along the anteroposterior axis, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly forwardBinMm: number;
  /**
   * Minimum lateral skin-to-skin clearance gap, mm (non-negative).
   *
   * @minimum 0
   */
  readonly clearanceGapMm: number;
  /**
   * Integer count of uniformly spaced phase samples per lofted skin ring.
   *
   * @minimum 8
   */
  readonly ringPhases: number;
}
