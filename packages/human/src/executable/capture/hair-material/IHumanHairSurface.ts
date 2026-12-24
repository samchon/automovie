import type * as THREE from "three";

/** One surface with pictures of its own. */
export interface IHumanHairSurface {
  readonly material: THREE.MeshPhysicalMaterial;

  /** Release it together with its pictures. */
  dispose(): void;
}
