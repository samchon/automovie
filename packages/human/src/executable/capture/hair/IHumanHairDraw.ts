import type * as THREE from "three";

import type { IHumanScalpHair } from "../../../internal/scalp-hair";

/** One staged scalp draw, borrowed from its mount until disposal. */
export interface IHumanHairDraw {
  /** Object name, `scalp.` followed by the representation. */
  readonly name: string;

  /** Guide snapshot of the staged cut. */
  readonly crop: IHumanScalpHair;

  /** Buffers of the cut in this representation, in figure metres. */
  readonly geometry: THREE.BufferGeometry;

  /** Borrowed tinted surface. */
  readonly material: THREE.MeshPhysicalMaterial;
}
