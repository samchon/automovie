import type { AutoMovieHumanHairColor } from "@automovie/interface";
import type * as THREE from "three";

/** One capture's immutable borrowed surfaces and resident base-level pixel storage. */
export interface IHumanHairMaterials {
  /** Borrow a surface until disposal. Omit the call for shaved or absent hair. */
  get(color: AutoMovieHumanHairColor, masked: boolean): THREE.MeshPhysicalMaterial;

  /**
   * Retained raw RGBA bytes, excluding any driver overhead.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly textureBytes: number;

  /**
   * Resident material variants, at most two per colour.
   *
   * @minimum 0
   * @maximum 18
   * @multipleOf 1
   */
  readonly materialCount: number;

  /**
   * Lifetime atlas builds including a retired atlas.
   *
   * @minimum 0
   * @maximum 1
   * @multipleOf 1
   */
  readonly coverageBuilds: number;

  /** Retire all borrowed surfaces and their shared texture. Repeat calls do nothing. */
  dispose(): void;
}
