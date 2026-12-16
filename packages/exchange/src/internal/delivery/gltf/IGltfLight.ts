/** KHR_lights_punctual parameters in linear RGB and photometric units. */
export interface IGltfLight {
  /** Emission pattern. */
  readonly type: "point" | "directional" | "spot";
  /**
   * Linear RGB multipliers.
   *
   * @minItems 3
   * @maxItems 3
   */
  readonly color: readonly number[];
  /**
   * Lux for directional lights, candela for local lights.
   *
   * @minimum 0
   */
  readonly intensity: number;
  /**
   * Cutoff in metres. Omitted for infinite reach.
   *
   * @exclusiveMinimum 0
   */
  readonly range?: number;
  /** Half angles in radians, for spot lights only. */
  readonly spot?: Record<"innerConeAngle" | "outerConeAngle", number>;
}
