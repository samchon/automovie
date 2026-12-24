/** Share of the vermilion at any point of one rest skin. */
export interface IHumanLipWeight {
  /** One per surface owner whose skin may be vermilion. */
  readonly owners: Uint8Array;

  /**
   * One per vertex of the oral lining next to the lips, falling to zero inside the
   * mouth and zero on every other vertex. Such a vertex takes this share of what
   * `weigh` tells there.
   */
  readonly wet: Float32Array;

  /** Depth per vertex of the fold in which the lips meet, one at their rim. */
  readonly fold: Float32Array;

  /**
   * Share in `[0, 1]` at a point on such an owner or behind it, metres.
   *
   * It blends over less than an edge of the mesh, so weights stored per vertex
   * run out along the edges that cross the border. An image reads it per texel.
   */
  weigh(x: number, y: number, z: number): number;

  /**
   * Place of a rest height and lateral place, metres, across the mouth and between the
   * seam and either border (`placeHumanLips`), or null where it cannot be told.
   */
  readonly place: ((y: number, z: number) => readonly [across: number, place: number]) | null;
}
