import type { AutoMovieHumanHairColor } from "@automovie/interface";
import type * as THREE from "three";

import type { IHumanHairAtlas } from "../../../internal/scalp-hair";

/** One capture's immutable borrowed hair surfaces. */
export interface IHumanHairMaterials {
  /**
   * Borrow the surface of a head of strands, which reads their vertex colours.
   * Omit the call for shaved or absent hair.
   */
  strands(color: AutoMovieHumanHairColor): THREE.MeshPhysicalMaterial;

  /**
   * Make the surface of one atlas of cards, which the caller releases together
   * with its two pictures by `dispose`.
   */
  cards(color: AutoMovieHumanHairColor, atlas: IHumanHairAtlas): {
    readonly material: THREE.MeshPhysicalMaterial;
    dispose(): void;
  };

  /**
   * Borrow the opaque surface of one modelled strand, such as a lash. A mixture,
   * which one strand cannot show, takes its display swatch.
   */
  shaft(color: AutoMovieHumanHairColor): THREE.MeshPhysicalMaterial;

  /**
   * Resident material variants, at most two per colour.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly materialCount: number;

  /** Retire all borrowed surfaces. Repeat calls do nothing. */
  dispose(): void;
}
