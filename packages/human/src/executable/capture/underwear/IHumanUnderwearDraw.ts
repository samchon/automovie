import type { IAutoMovieGarmentStretchFit } from "@automovie/interface";
import type * as THREE from "three";

/** One fitted layer and the draw buffer whose coverage is measured. */
export interface IHumanUnderwearDraw {
  readonly layer: IAutoMovieGarmentStretchFit.ILayer;
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  readonly attribute: THREE.Float32BufferAttribute;
}
