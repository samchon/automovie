import type * as THREE from "three";

import type { HumanHairColor } from "../../../internal/hair-material/HumanHairColor";
import type { IHumanScalpHair } from "../../../internal/scalp-hair";

/** One staged scalp draw, borrowed from its mount until disposal. */
export interface IHumanHairDraw {
  /** Hairs of the staged cut. */
  readonly crop: IHumanScalpHair;

  /** Colour of the hair. */
  readonly color: HumanHairColor;

  /** Single hairs of the cut, in figure metres. */
  readonly geometry: THREE.BufferGeometry;

  /** Borrowed tinted surface. */
  readonly material: THREE.MeshPhysicalMaterial;
}
