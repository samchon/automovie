import type * as THREE from "three";

import type { IHumanHairAtlas, IHumanScalpHair } from "../../../internal/scalp-hair";

/** One grown cut and the buffer built from it. */
export interface IHumanHairCut {
  /** Style, length, curl, hairline and mixture, the fields that shape the buffer. */
  readonly key: string;
  readonly crop: IHumanScalpHair;

  /** Single hairs. */
  readonly geometry: THREE.BufferGeometry;

  /** Strips over the locks, null for hair without locks. */
  readonly cards: { readonly geometry: THREE.BufferGeometry; readonly atlas: IHumanHairAtlas } | null;

  /**
   * Requested bytes of the resident buffers and pictures.
   *
   * @minimum 0
   */
  bytes: number;
}
