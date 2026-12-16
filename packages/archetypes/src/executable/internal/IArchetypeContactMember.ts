import type * as THREE from "three";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

/** The placed object and the exact posed model that produced it. */
export interface IArchetypeContactMember {
  readonly object: THREE.Object3D;
  readonly model: AutoMovieArchetype;
}
