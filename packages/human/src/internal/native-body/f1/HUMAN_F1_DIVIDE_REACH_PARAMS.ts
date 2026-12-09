import type { IHumanDivideReachParams } from "../divide/IHumanDivideReachParams";

/**
 * Pure specimen parameter preset supplying the dividing-plane reach radii (mm)
 * for F1.
 *
 * Provenance (`ESTIMATE` — single-specimen bounds for F1):
 * - `rowMm = 60`: exceeds the widest F1 hand and foot half-breadth around the
 *   wrist and knuckle/toe head planes.
 * - `webMm = 30`: half of `rowMm`, bounding each interdigital web plane about
 *   the midpoint of adjacent knuckle joints.
 * - `hipMm = 200`: reach around the hip horizontal split between trunk and leg.
 * - `crotchMm = 120`: reach around the midsagittal plane between left and right
 *   thighs.
 *
 * Immature single-specimen preset: cross-subject scaling should derive these
 * reaches from subject hand/foot breadth and thigh/pelvic calipers (#3175).
 */
export const HUMAN_F1_DIVIDE_REACH_PARAMS: IHumanDivideReachParams = {
  rowMm: 60,
  webMm: 30,
  hipMm: 200,
  crotchMm: 120,
};
