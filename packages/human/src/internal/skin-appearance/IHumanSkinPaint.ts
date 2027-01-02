import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanIrisPaint } from "./IHumanIrisPaint";

interface IReflectance {
  readonly rgb: readonly [number, number, number];
  readonly clipped: number;
}

interface ISkinTone {
  readonly skin: IReflectance;
  readonly regions: Readonly<Record<string, IReflectance>>;
}

/**
 * One admitted appearance resolved on one prepared generation. Unchanged
 * inputs return the identical object, and unchanged parts keep identical
 * arrays. Issued arrays are never written again, so identity implies content.
 */
export interface IHumanSkinPaint {
  /** Borrowed immutable owner. Equal vertex counts do not imply the same chart. */
  readonly bodyMesh: IAutoMovieMesh;

  /** Regional spectra of the base pigment, shared with the texture bake. */
  readonly tone?: ISkinTone;

  /** Linear RGB skin material base, or null to keep the prepared one. */
  readonly base: readonly [number, number, number] | null;

  /**
   * Skin material microfacet roughness, or null to keep the prepared one.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly roughness: number | null;

  /**
   * Scale of the skin material's dielectric reflection, or null to keep the
   * prepared one.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly specularIntensity: number | null;

  /**
   * Index of refraction of the skin material, or null to keep the prepared one.
   *
   * @minimum 1
   */
  readonly ior: number | null;

  /**
   * Strictly increasing body vertices whose factor departs from the prepared
   * one. Empty while `base` is null.
   */
  readonly vertices: Uint32Array;

  /** Three linear RGB factors over `base` per listed vertex. */
  readonly factors: Float32Array;

  /** Repainted globes. Empty keeps every prepared globe. */
  readonly eyes: readonly IHumanIrisPaint[];

  /**
   * Largest gamut clip of the regional albedo, linear channel units.
   *
   * @minimum 0
   */
  readonly clipped: number;

  /** Regions of the colour that this skin has no landmarks for, by name. */
  readonly missing: readonly string[];
}
