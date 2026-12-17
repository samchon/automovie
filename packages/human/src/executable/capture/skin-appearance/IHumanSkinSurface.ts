import type * as THREE from "three";

/** One drawn skin material with the template values it restores. */
export interface IHumanSkinSurface {
  readonly material: THREE.MeshPhysicalMaterial;
  readonly color: THREE.Color;
  readonly roughness: number;
  readonly specularIntensity: number;
  readonly ior: number;
}
