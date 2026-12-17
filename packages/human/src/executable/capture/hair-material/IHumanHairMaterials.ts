import type { AutoMovieHumanHairColor } from "@automovie/interface";
import type * as THREE from "three";

/** One capture's immutable borrowed surfaces and resident base-level pixel storage. */
export interface IHumanHairMaterials {
  /** Borrow a surface until disposal. Omit the call for shaved or absent hair. */
  get(
    color: AutoMovieHumanHairColor,
    masked: boolean,
  ): THREE.MeshPhysicalMaterial;

  /**
   * Borrow the opaque surface of one modelled strand, such as a lash. It is the
   * ribbon surface, except that a mixture, which one strand cannot show, takes
   * its display swatch.
   */
  shaft(color: AutoMovieHumanHairColor): THREE.MeshPhysicalMaterial;

  /**
   * Retained raw RGBA bytes, excluding any driver overhead.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly textureBytes: number;

  /**
   * Resident material variants, at most two per colour and a shaft of gray.
   *
   * @minimum 0
   * @maximum 19
   * @multipleOf 1
   */
  readonly materialCount: number;

  /**
   * Lifetime atlas builds including retired ones: the white coverage and the
   * gray mixture.
   *
   * @minimum 0
   * @maximum 2
   * @multipleOf 1
   */
  readonly coverageBuilds: number;

  /** Retire all borrowed surfaces and their shared textures. Repeat calls do nothing. */
  dispose(): void;
}
