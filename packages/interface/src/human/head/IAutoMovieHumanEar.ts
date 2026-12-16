/**
 * One auricle, measured on the living head held in the Frankfort plane.
 *
 * The definitions are those of the Korean multicentre survey of the external
 * ear (Cho et al. 2025, J Korean Med Sci 40(22):e107): adult ears average 67 mm
 * long and 29 mm broad in men and 64.5 and 27.4 mm in women. Ears keep
 * lengthening through adulthood, from 63.9 mm in men in their twenties to 69.5
 * mm at 70 and over, while breadth and protrusion stay nearly constant.
 */
export interface IAutoMovieHumanEar {
  /**
   * Ear length: superaurale, the highest point of the helix, to subaurale, the
   * lowest point of the lobule, millimetres. This line is the auricle's long
   * axis.
   *
   * @minimum 15
   * @maximum 110
   */
  length: number;


  /**
   * Subaurale to intertragic notch along the ear axis, millimetres.
   *
   * @exclusiveMinimum 0
   * @maximum 110
   */
  lobuleLength?: number;

  /**
   * Concha superior to intertragic notch (Cho g-h), millimetres.
   *
   * @exclusiveMinimum 0
   * @maximum 110
   */
  conchaLength?: number;

  /**
   * Porion to maximal antihelical curvature (Cho b-k), millimetres.
   *
   * @exclusiveMinimum 0
   * @maximum 110
   */
  conchaBreadth?: number;

  /**
   * Floor depth from the conchal rim plane (Zhu P6 to P1-P3-P5), millimetres.
   *
   * @exclusiveMinimum 0
   * @maximum 110
   */
  conchaDepth?: number;

  /**
   * Rolled helix width in the auricular plane, millimetres.
   *
   * @exclusiveMinimum 0
   * @maximum 110
   */
  helixWidth?: number;

  /**
   * Open scapha between helix and antihelix, millimetres.
   *
   * @exclusiveMinimum 0
   * @maximum 110
   */
  scaphaWidth?: number;

  /**
   * Antihelix width in the auricular plane, millimetres.
   *
   * @exclusiveMinimum 0
   * @maximum 110
   */
  antihelixWidth?: number;

  /**
   * Distance down the ear axis from superaurale to otobasion superius, millimetres.
   *
   * @exclusiveMinimum 0
   * @maximum 110
   */
  attachmentDrop?: number;

  /**
   * Total thickness of the auricular sheet including both skin layers, millimetres.
   *
   * @exclusiveMinimum 0
   * @maximum 110
   */
  plateThickness?: number;
  /**
   * Ear breadth: otobasion superius, where the helix leaves the scalp, to the
   * most posterior point of the helix, perpendicular to the long axis,
   * millimetres.
   *
   * @minimum 10
   * @maximum 70
   */
  breadth: number;

  /**
   * Protrusion: distance of the helix rim from the scalp behind it at the level
   * of the tragus, millimetres.
   *
   * @minimum 0
   * @maximum 50
   */
  protrusion: number;
}
