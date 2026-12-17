import type { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type * as THREE from "three";

/** One fitted component and the draw buffers whose coverage is measured. */
export interface IHumanUnderwearDraw {
  readonly shell: AutoMovieArchetypeUnderwear.IShell;
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  readonly attribute: THREE.Float32BufferAttribute;
}
