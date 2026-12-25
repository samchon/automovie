import type { IAutoMovieHumanDentition } from "@automovie/interface";

/**
 * Form of an adult's gums.
 *
 * ESTIMATE: the thickness, that of free gingiva. It stays within the clearance that the
 * vestibule and the tongue keep (`HUMAN_MOUTH_PRIOR_MUCOSA`).
 *
 * @reference Chu, Tarnow, Tan and Stappert 2009, Int J Periodontics Restorative
 *   Dent 29:321-327, abstract: the papilla's share of the crown's height.
 */
export const HUMAN_MOUTH_PRIOR_GUM: Readonly<Required<IAutoMovieHumanDentition.IGum>> = {
  thickness: 1,
  papilla: 0.42,
};
