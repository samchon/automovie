import type * as THREE from "three";

import type { IHumanScalpHair } from "../../../internal/scalp-hair";

/** One grown cut and the buffer built from it. */
export interface IHumanHairCut {
  /** Style, length, curl, hairline and mixture, the fields that shape the buffer. */
  readonly key: string;
  readonly crop: IHumanScalpHair;
  readonly geometry: THREE.BufferGeometry;

  /**
   * Requested bytes of the resident buffer.
   *
   * @minimum 0
   */
  bytes: number;
}
