/** Share of the vermilion at any point of one rest skin. */
export interface IHumanLipWeight {
  /** One per surface owner whose skin may be vermilion. */
  readonly owners: Uint8Array;

  /**
   * Share in `[0, 1]` at a point on such an owner, metres.
   *
   * It blends over less than an edge of the mesh, so weights stored per vertex
   * run out along the edges that cross the border. An image reads it per texel.
   */
  weigh(x: number, y: number, z: number): number;
}
