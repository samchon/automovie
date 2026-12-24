import type { AutoMovieHumanHairColor } from "@automovie/interface";
import type * as THREE from "three";

import type { IHumanHairAtlas } from "../../../internal/scalp-hair";
import type { IHumanHairSurface } from "./IHumanHairSurface";

/** One capture's immutable borrowed hair surfaces. */
export interface IHumanHairMaterials {
  /**
   * Borrow the surface of a head of strands, which reads their vertex colours.
   * Omit the call for shaved or absent hair.
   */
  strands(color: AutoMovieHumanHairColor): THREE.MeshPhysicalMaterial;

  /** Make the surface of the core, the strips or the strokes with their pictures, which the caller releases. */
  cards(
    id: "hair.cards" | "hair.core" | "hair.strokes",
    color: AutoMovieHumanHairColor,
    atlas: Pick<IHumanHairAtlas, "flow" | "shade" | "size">,
  ): IHumanHairSurface;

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
