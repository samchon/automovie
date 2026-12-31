/** Why one feature of a surface stops to be the only nearest one. */
export interface ISurfaceGapTurnChange {
  /**
   * `bend` where the nearest place passes into a neighbouring feature, as from a face onto its edge. The
   * normal goes on without a jump, and the rate at which it turns changes. `jump` where a place with
   * another normal can become as near, as in a valley, over a slot and before a ridge. `surface` where the
   * centre can come so near to the surface that no direction is left. `open` where nothing is proved behind.
   */
  readonly type: "bend" | "jump" | "surface" | "open";
  /**
   * Share of the way at which another feature is certainly the nearest, wherever beside the way the centre may
   * lie. `null` where that is certain nowhere on this way, as where a second place comes just as near and goes
   * away again.
   */
  readonly by: number | null;
}
