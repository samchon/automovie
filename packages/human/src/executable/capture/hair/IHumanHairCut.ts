import type * as THREE from "three";

import type { IHumanScalpHair } from "../../../internal/scalp-hair";

/** One sampled cut and the buffer built from it. */
export interface IHumanHairCut {
  /** Style, length, curl and hairline, the fields that shape the guides. */
  readonly key: string;
  readonly crop: IHumanScalpHair;
  readonly geometry: THREE.BufferGeometry;

  /**
   * Index count after each guide of the buffer reordered for distant drawing,
   * null until a distance first thins it.
   */
  ends: Uint32Array | null;

  /**
   * Requested bytes of the resident buffer.
   *
   * @minimum 0
   */
  bytes: number;
}
