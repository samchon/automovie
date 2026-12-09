/**
 * Injectable anatomical proportion parameters for the labial vermilion and
 * oral-fissure curve laws.
 */
export interface IHumanLipsLawParams {
  /**
   * Philtral crest half-spacing as a share of full mouth breadth
   * (`0 < crestShare < 0.5`).
   *
   * Basis: `Source` (FaceBase 3D Facial Norms white adults: 0.245–0.261 full
   * crista-philtri spacing / mouth width; Jayaratne et al. 2013 Chinese
   * adults: 0.247–0.258 -> half-spacing ~0.125).
   */
  readonly crestShare: number;
}
