import type { IHumanCanonicalChartEntry } from "./IHumanCanonicalChartEntry";

/**
 * Canonical 7-tile semantic UV/UDIM chart table for human figures, independent
 * of part or component array order.
 *
 * Source: `google/GNM@786bc242b0c37c40009c585baf5de4a3ee1c4539` (Apache-2.0),
 * `gnm/shape/gnm_udim.py:25-84`.
 *
 * Eye interiors (sclera, iris, pupil) and corneal exteriors occupy distinct
 * tiles so anterior corneal caps never overlap scleral texels in `[0, 1]^2`.
 */
export const HUMAN_CANONICAL_UV_CHARTS: readonly IHumanCanonicalChartEntry[] =
  Object.freeze([
    Object.freeze({ id: "skin", tile: 1001, uOffset: 0, vOffset: 0 }),
    Object.freeze({ id: "leftEyeInterior", tile: 1002, uOffset: 1, vOffset: 0 }),
    Object.freeze({ id: "leftEyeExterior", tile: 1003, uOffset: 2, vOffset: 0 }),
    Object.freeze({ id: "rightEyeInterior", tile: 1004, uOffset: 3, vOffset: 0 }),
    Object.freeze({ id: "rightEyeExterior", tile: 1005, uOffset: 4, vOffset: 0 }),
    Object.freeze({ id: "teethAndGums", tile: 1006, uOffset: 5, vOffset: 0 }),
    Object.freeze({ id: "tongue", tile: 1007, uOffset: 6, vOffset: 0 }),
  ]);
