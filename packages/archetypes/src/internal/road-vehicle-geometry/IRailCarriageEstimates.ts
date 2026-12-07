/**
 * Provisional thicknesses and interior staging dimensions of the rail
 * carriage, metres.
 */
export interface IRailCarriageEstimates {
  /** The coupler's reach beyond each end. */
  coupler: number;

  /** A side door's clear height. */
  doorHeight: number;

  /** The side wall's thickness. */
  wall: number;

  /** The landing strip's depth inboard of each door. */
  threshold: number;

  /** A transverse seat's depth. */
  seatDepth: number;

  /** A seat back's height. */
  seatBack: number;
}
