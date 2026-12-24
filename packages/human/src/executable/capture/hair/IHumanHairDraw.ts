import type { AutoMovieHumanHairColor } from "@automovie/interface";
import type * as THREE from "three";

import type { IHumanScalpHair } from "../../../internal/scalp-hair";

/** One staged scalp draw, borrowed from its mount until disposal. */
export interface IHumanHairDraw {
  /** Hairs of the staged cut. */
  readonly crop: IHumanScalpHair;

  /** Colour of the hair. */
  readonly color: AutoMovieHumanHairColor;

  /** Single hairs of the cut, in figure metres. */
  readonly geometry: THREE.BufferGeometry;

  /** Borrowed tinted surface. */
  readonly material: THREE.MeshPhysicalMaterial;
}
