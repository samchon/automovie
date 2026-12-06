/**
 * One scenic ship kind's reference figures and the vessel they come from.
 */
export interface IScenicShipProfile {
  /** Length, beam, draft and freeboard, metres, and mass, kilograms. */
  dimensions: readonly [
    length: number,
    beam: number,
    draft: number,
    freeboard: number,
    mass: number,
  ];

  /** The stern's half-width as a share of the half-beam. */
  stern: number;

  /** The reference vessel. */
  source: string;
}
