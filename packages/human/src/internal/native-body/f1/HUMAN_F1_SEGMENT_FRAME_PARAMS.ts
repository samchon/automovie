import type { IHumanSegmentFrameParams } from "../segment-frames/IHumanSegmentFrameParams";

/**
 * F1 specimen parameter preset for non-ISB local segment frames (`Own` /
 * `ESTIMATE` in `f1-rules.md`):
 * - `auriclePlaneNormal`: outward (+Z) normal of the least-squares auricular
 *   plane `z = 26.36 - 0.651 x + 0.041 y` fitted to F1's helix ridge scan.
 * - `breastOriginDepthMm`: 30 mm axial distance from F1's chest-interior breast
 *   path root (`breastRoot`) to the dome apex frame origin.
 *
 * Provisional status: single-specimen calibrated starting values; replace once
 * multi-subject auricular protrusion angles and thoracic breast-root imaging
 * calibrate these priors across people.
 */
export const HUMAN_F1_SEGMENT_FRAME_PARAMS: IHumanSegmentFrameParams = {
  auriclePlaneNormal: [0.651, -0.041, 1],
  breastOriginDepthMm: 30,
};
