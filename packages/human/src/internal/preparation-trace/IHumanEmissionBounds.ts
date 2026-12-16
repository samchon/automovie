/** Position bounds in metres and owners whose station extrema changed. */
export interface IHumanEmissionBounds {
  /**
   * Position slots emitted by construction.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly vertices: number;
  /**
   * Position slots referenced by at least one triangle.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly active: number;
  /**
   * @minItems 3
   * @maxItems 3
   */
  readonly positions: readonly [number, number][];
  /**
   * @minItems 3
   * @maxItems 3
   */
  readonly activePositions: readonly [number, number][];
  readonly changedOwners: readonly string[];
}
