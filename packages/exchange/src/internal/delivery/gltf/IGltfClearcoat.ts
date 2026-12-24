/** Transparent layer over the surface under KHR_materials_clearcoat. */
export interface IGltfClearcoat {
  /** Strength of the layer. */
  readonly clearcoatFactor: number;
  /** Microfacet roughness of the layer. Absent, it is 0. */
  readonly clearcoatRoughnessFactor?: number;
}
