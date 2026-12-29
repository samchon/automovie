import type * as THREE from "three";

import type { IHumanScalpHair } from "../../../internal/scalp-hair";
import type { IHumanHairLayer } from "./IHumanHairLayer";

/** One grown cut and the buffer built from it. */
export interface IHumanHairCut {
  /** Style, length, curl, hairline and mixture, the fields that shape the buffer. */
  readonly key: string;
  /** Identity of the growth, shared by covers with different pigments. */
  readonly growth: string;
  readonly crop: IHumanScalpHair;

  /** Single hairs. */
  readonly geometry: THREE.BufferGeometry;

  /** What draws the locks, in the order of drawing, empty for hair without locks. */
  readonly layers: readonly IHumanHairLayer[];

  /**
   * Requested bytes of the resident buffers and pictures.
   *
   * @minimum 0
   */
  bytes: number;
}
