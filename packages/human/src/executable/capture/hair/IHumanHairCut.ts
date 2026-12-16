import type * as THREE from "three";

import type { IHumanScalpHair } from "../../../internal/scalp-hair";

/** One sampled cut and the buffers built from it, at most one per representation. */
export interface IHumanHairCut {
  /** Style, length, curl and hairline, the fields that shape the guides. */
  readonly key: string;
  readonly crop: IHumanScalpHair;
  readonly buffers: Map<"direct" | "cards", THREE.BufferGeometry>;

  /**
   * Requested bytes of every resident buffer.
   *
   * @minimum 0
   */
  bytes: number;
}
