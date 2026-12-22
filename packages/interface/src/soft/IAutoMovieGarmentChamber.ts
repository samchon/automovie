/**
 * The air between an open garment and the body, which enters and leaves by its rims and
 * through its cloth.
 */
export interface IAutoMovieGarmentChamber {
  /**
   * Air permeability of the cloth in metres per second at 100 Pa, as ISO 9237 measures it.
   *
   * @exclusiveMinimum 0
   */
  permeability: number;

  /**
   * Seconds in which the pressure closes all but 1/e of the way to its balance.
   *
   * @exclusiveMinimum 0
   */
  relaxation: number;

  /**
   * Metres from a rim over which the pressure rises from that outside to that inside.
   *
   * @exclusiveMinimum 0
   */
  band: number;

  /**
   * Share of the momentum of the air leaving by a rim that its cloth takes up on the way.
   *
   * @minimum 0
   * @maximum 1
   */
  turn: number;
}
