import type { AutoMovieHumanHairColor } from "@automovie/interface";
import type * as THREE from "three";

/** One capture's immutable borrowed surfaces and resident base-level pixel storage. */
export interface IHumanHairMaterials {
  /**
   * Borrow the cutout surface of hair cards. Omit the call for shaved or absent
   * hair.
   *
   * @param seed Appearance seed that draws gray's white share, zero by default.
   */
  card(color: AutoMovieHumanHairColor, seed?: number): THREE.MeshPhysicalMaterial;

  /**
   * Borrow the opaque surface of one modelled strand, such as a lash. A mixture,
   * which one strand cannot show, takes its display swatch.
   */
  shaft(color: AutoMovieHumanHairColor): THREE.MeshPhysicalMaterial;

  /**
   * Retained raw RGBA bytes, excluding mip levels and any driver overhead.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly textureBytes: number;

  /**
   * Resident material variants, at most two per single colour, a gray shaft and
   * one gray card per seed.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly materialCount: number;

  /**
   * Lifetime card bakes including retired ones: the white strands and one gray
   * mixture per seed.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly coverageBuilds: number;

  /** Retire all borrowed surfaces and their shared textures. Repeat calls do nothing. */
  dispose(): void;
}
